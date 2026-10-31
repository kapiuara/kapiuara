import { describe, expect, it } from "vitest";
import {
  correrMes,
  diasConEventos,
  duracionEnDias,
  eventosDelDia,
  eventosDelMes,
  ocupaElDia,
  semanasDelMes,
  visiblesYResto,
  type KapiCalendarEvent
} from "./eventCalendarLogic";

/*
 * Las fechas van SIEMPRE con hora: `new Date("2026-03-10")` se parsea como UTC y en un huso
 * detrás de UTC cae el día anterior en local, mientras que `new Date("2026-03-10T00:00:00")` es
 * local. Es la misma trampa de husos que `aDia` existe para neutralizar, y un test que la pisa
 * falla por el huso de quien lo corre, no por el código.
 */
const ev = (id: string, start: string, end?: string, title = id): KapiCalendarEvent => ({
  id,
  title,
  start: new Date(start),
  ...(end ? { end: new Date(end) } : {})
});

describe("ocupaElDia", () => {
  it("un evento de un día ocupa sólo ese día", () => {
    const e = ev("a", "2026-03-10T00:00:00");
    expect(ocupaElDia(e, new Date("2026-03-10T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-09T00:00:00"))).toBe(false);
    expect(ocupaElDia(e, new Date("2026-03-11T00:00:00"))).toBe(false);
  });

  it("el fin es INCLUSIVO: del 3 al 5 son tres días", () => {
    // Es la diferencia con las librerías que usan fin exclusivo, y la razón por la que el
    // llamador ya no tiene que sumarle un día al rango antes de pasarlo.
    const e = ev("a", "2026-03-03T00:00:00", "2026-03-05T00:00:00");
    expect(ocupaElDia(e, new Date("2026-03-03T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-04T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-05T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-06T00:00:00"))).toBe(false);
  });

  it("la hora no cuenta: dos instantes del mismo día son el mismo día", () => {
    // Comparar por instante es de dónde salen los errores de un día: un evento guardado a las
    // 23:00 y un día leído a las 00:00 no son iguales como números.
    const e = ev("a", "2026-03-10T23:30:00");
    expect(ocupaElDia(e, new Date("2026-03-10T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-10T08:15:00"))).toBe(true);
  });

  it("un rango invertido vale un día, no desaparece", () => {
    const e = ev("a", "2026-03-10T00:00:00", "2026-03-05T00:00:00");
    expect(ocupaElDia(e, new Date("2026-03-10T00:00:00"))).toBe(true);
    expect(ocupaElDia(e, new Date("2026-03-07T00:00:00"))).toBe(false);
    expect(duracionEnDias(e)).toBe(1);
  });

  it("cuenta los días cruzando el cambio de mes", () => {
    expect(duracionEnDias(ev("a", "2026-03-30T00:00:00", "2026-04-02T00:00:00"))).toBe(4);
  });
});

describe("eventosDelDia", () => {
  it("pone primero el más largo, para que no salte de fila entre celdas", () => {
    const largo = ev("largo", "2026-03-09T00:00:00", "2026-03-12T00:00:00");
    const corto = ev("corto", "2026-03-10T00:00:00");
    expect(eventosDelDia([corto, largo], new Date("2026-03-10T00:00:00")).map((e) => e.id)).toEqual([
      "largo",
      "corto"
    ]);
  });

  it("con igual duración ordena por inicio, y después por título", () => {
    const b = ev("b", "2026-03-10T00:00:00", undefined, "Bravo");
    const a = ev("a", "2026-03-10T00:00:00", undefined, "Alfa");
    expect(eventosDelDia([b, a], new Date("2026-03-10T00:00:00")).map((e) => e.title)).toEqual([
      "Alfa",
      "Bravo"
    ]);
  });
});

describe("visiblesYResto", () => {
  it("si entran todos no hay cartel", () => {
    const es = [ev("a", "2026-03-10T00:00:00"), ev("b", "2026-03-10T00:00:00")];
    expect(visiblesYResto(es, 2)).toEqual({ visibles: es, resto: 0 });
  });

  it("si sobra uno muestra max-1 y dice +2, no max y +1", () => {
    // Mostrar `max` y decir «+1» obliga a abrir el popover para ver UN evento que entraba en el
    // lugar que ocupa el propio cartel.
    const es = [
      ev("a", "2026-03-10T00:00:00"),
      ev("b", "2026-03-10T00:00:00"),
      ev("c", "2026-03-10T00:00:00")
    ];
    const r = visiblesYResto(es, 2);
    expect(r.visibles.map((e) => e.id)).toEqual(["a"]);
    expect(r.resto).toBe(2);
  });

  it("con max 0 no muestra ninguno y los cuenta todos", () => {
    expect(visiblesYResto([ev("a", "2026-03-10T00:00:00")], 0)).toEqual({ visibles: [], resto: 1 });
  });
});

describe("semanasDelMes", () => {
  it("siempre seis semanas de siete días", () => {
    const s = semanasDelMes(new Date(2026, 2, 15));
    expect(s).toHaveLength(6);
    expect(s.every((w) => w.length === 7)).toBe(true);
  });
});

describe("eventosDelMes", () => {
  it("incluye los que entran al mes aunque hayan empezado antes", () => {
    const cruza = ev("cruza", "2026-02-25T00:00:00", "2026-03-02T00:00:00");
    const fuera = ev("fuera", "2026-01-10T00:00:00");
    const ids = eventosDelMes([cruza, fuera], new Date(2026, 2, 15)).map((e) => e.id);
    expect(ids).toEqual(["cruza"]);
  });
});

describe("correrMes", () => {
  it("no arrastra el día: del 31 de enero se va a febrero, no a marzo", () => {
    // `setMonth` sobre un 31 salta de mes cuando el destino tiene menos días. Es el clásico.
    const r = correrMes(new Date(2026, 0, 31), 1);
    expect(r.getMonth()).toBe(1);
    expect(r.getFullYear()).toBe(2026);
  });

  it("cruza el año para atrás", () => {
    const r = correrMes(new Date(2026, 0, 15), -1);
    expect(r.getFullYear()).toBe(2025);
    expect(r.getMonth()).toBe(11);
  });
});

describe("diasConEventos", () => {
  it("marca cada día que el evento ocupa, no sólo el primero", () => {
    const mapa = diasConEventos([ev("a", "2026-03-03T00:00:00", "2026-03-05T00:00:00")], 2026);
    expect(mapa.size).toBe(3);
    expect(mapa.get(new Date(2026, 2, 4).getTime())?.total).toBe(1);
  });

  it("suma cuando dos eventos caen el mismo día", () => {
    const mapa = diasConEventos([ev("a", "2026-03-10T00:00:00"), ev("b", "2026-03-10T00:00:00")], 2026);
    expect(mapa.get(new Date(2026, 2, 10).getTime())?.total).toBe(2);
  });

  it("recorta a los días del año pedido", () => {
    // Un evento de fin de año toca dos años: en el de 2026 sólo entran sus días de 2026.
    const mapa = diasConEventos([ev("a", "2025-12-30T00:00:00", "2026-01-02T00:00:00")], 2026);
    expect(mapa.size).toBe(2);
    expect(mapa.has(new Date(2025, 11, 31).getTime())).toBe(false);
  });
});
