import { describe, expect, it } from "vitest";
import {
  scatterAxis,
  scatterInside,
  scatterPosition,
  scatterTickLabel,
  type KapiScatterAxis
} from "./scatterLogic";

describe("scatterAxis", () => {
  it("redondea la ventana hacia afuera, no recorta datos", () => {
    const eje = scatterAxis([3, 47, 22]);
    expect(eje.min).toBeLessThanOrEqual(3);
    expect(eje.max).toBeGreaterThanOrEqual(47);
    expect(eje.ticks[0]).toBe(eje.min);
    expect(eje.ticks.at(-1)).toBe(eje.max);
  });

  it("NO fuerza el cero, que es la diferencia con `barScale`", () => {
    // Sueldos entre 180k y 220k: arrancar en cero aplastaría la nube contra el borde de arriba.
    const eje = scatterAxis([180000, 195000, 220000]);
    expect(eje.min).toBeGreaterThan(0);
  });

  it("los pasos son redondos (1, 2, 5 × 10ⁿ)", () => {
    const eje = scatterAxis([0, 100], 4);
    const pasos = eje.ticks.slice(1).map((t, i) => Number((t - eje.ticks[i]!).toPrecision(12)));
    expect(new Set(pasos).size).toBe(1);
    const paso = pasos[0]!;
    const mantisa = paso / 10 ** Math.floor(Math.log10(paso));
    expect([1, 2, 5]).toContain(Number(mantisa.toPrecision(6)));
  });

  it("valores negativos entran enteros", () => {
    const eje = scatterAxis([-30, -5, 10]);
    expect(eje.min).toBeLessThanOrEqual(-30);
    expect(eje.max).toBeGreaterThanOrEqual(10);
  });

  it("todos los valores iguales abren una ventana en vez de una de ancho cero", () => {
    // Con min === max no se puede dibujar nada: cada punto dividiría por cero.
    const eje = scatterAxis([50, 50, 50]);
    expect(eje.max).toBeGreaterThan(eje.min);
  });

  it("un solo valor también", () => {
    const eje = scatterAxis([7]);
    expect(eje.max).toBeGreaterThan(eje.min);
  });

  it("cero repetido no rompe (el margen no puede salir de un valor cero)", () => {
    const eje = scatterAxis([0, 0]);
    expect(eje.max).toBeGreaterThan(eje.min);
    expect(Number.isFinite(eje.min)).toBe(true);
  });

  it("sin valores, o con valores no finitos, da una ventana usable", () => {
    for (const entrada of [[], [NaN, Infinity]]) {
      const eje = scatterAxis(entrada);
      expect(eje.max).toBeGreaterThan(eje.min);
      expect(eje.ticks.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("descarta los no finitos y usa el resto", () => {
    expect(scatterAxis([NaN, 10, 20, Infinity]).max).toBeGreaterThanOrEqual(20);
  });

  it("una nube grande no revienta: el mínimo y el máximo no van por spread", () => {
    // `Math.min(...valores)` pasa el array entero como ARGUMENTOS de la llamada. Medido: con
    // 200.000 valores tira `RangeError: Maximum call stack size exceeded`, así que el gráfico se
    // caía al renderizar una nube grande en vez de dibujarla.
    const muchos = Array.from({ length: 200_000 }, (_, i) => i);
    expect(() => scatterAxis(muchos)).not.toThrow();
    expect(scatterAxis(muchos).min).toBe(0);
  });

  it("valores grandes y juntos no cuelgan el bucle de marcas", () => {
    // El bucle acumulaba con `v += paso`. El ULP de 1e16 es 2,22, así que `1e16 + 0.5 === 1e16` es
    // **true**: `v` dejaba de avanzar, el `for` no terminaba nunca y la lista crecía hasta quedarse
    // sin memoria — observado sobre el código viejo con un timeout, el proceso no vuelve. Ahora
    // cada marca se deriva de su índice y el conteo se calcula antes de entrar al bucle.
    const eje = scatterAxis([1e16, 1e16 + 2]);
    expect(eje.ticks.length).toBeLessThanOrEqual(6);
    expect(Number.isFinite(eje.min)).toBe(true);
    expect(Number.isFinite(eje.max)).toBe(true);
  });

  it("un `tickCount` basura no cuelga ni da cero marcas", () => {
    for (const c of [0, -5, NaN]) {
      const eje = scatterAxis([0, 10], c);
      expect(eje.ticks.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("scatterPosition", () => {
  const x: KapiScatterAxis = { min: 0, max: 100, ticks: [] };
  const y: KapiScatterAxis = { min: 0, max: 100, ticks: [] };

  it("`cy` se mide desde arriba, y el gráfico lo da vuelta al posicionar desde abajo", () => {
    expect(scatterPosition({ x: 0, y: 0 }, x, y)).toEqual({ cx: 0, cy: 100 });
    expect(scatterPosition({ x: 100, y: 100 }, x, y)).toEqual({ cx: 100, cy: 0 });
    expect(scatterPosition({ x: 50, y: 50 }, x, y)).toEqual({ cx: 50, cy: 50 });
  });

  it("una ventana de ancho cero da el centro en vez de dividir por cero", () => {
    const plano: KapiScatterAxis = { min: 5, max: 5, ticks: [] };
    expect(scatterPosition({ x: 5, y: 5 }, plano, plano)).toEqual({ cx: 50, cy: 50 });
  });

  it("respeta una ventana que no arranca en cero", () => {
    const eje: KapiScatterAxis = { min: 200, max: 400, ticks: [] };
    expect(scatterPosition({ x: 300, y: 300 }, eje, eje)).toEqual({ cx: 50, cy: 50 });
  });
});

describe("scatterInside", () => {
  const eje: KapiScatterAxis = { min: 0, max: 10, ticks: [] };

  it("los bordes cuentan como adentro", () => {
    expect(scatterInside({ x: 0, y: 10 }, eje, eje)).toBe(true);
  });

  it("afuera es afuera, en cualquiera de los dos ejes", () => {
    expect(scatterInside({ x: -1, y: 5 }, eje, eje)).toBe(false);
    expect(scatterInside({ x: 5, y: 11 }, eje, eje)).toBe(false);
  });
});

describe("scatterTickLabel", () => {
  it("un entero se escribe entero", () => {
    expect(scatterTickLabel(10)).toBe("10");
    expect(scatterTickLabel(-3)).toBe("-3");
  });

  it("un decimal chico conserva dos decimales; uno grande, uno", () => {
    expect(scatterTickLabel(0.25)).toBe("0.25");
    expect(scatterTickLabel(12.5)).toBe("12.5");
  });

  it("un valor no finito no dibuja texto basura", () => {
    expect(scatterTickLabel(NaN)).toBe("");
    expect(scatterTickLabel(Infinity)).toBe("");
  });
});
