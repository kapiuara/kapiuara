import { describe, expect, it } from "vitest";
import {
  EMPTY_RANGE,
  formatRange,
  isCompleteRange,
  maskRangeInput,
  openEndedDay,
  parseRangeText,
  pickRangeDay,
  rangeInBounds,
  rangeDayState,
  sameRange
} from "./dateRangeLogic";

const d = (day: number, month = 1, year = 2026) => new Date(year, month - 1, day);

describe("pickRangeDay", () => {
  it("primer click: arranca el rango", () => {
    expect(pickRangeDay(EMPTY_RANGE, d(5))).toEqual({ from: d(5), to: null });
  });
  it("segundo click posterior: cierra el rango", () => {
    expect(pickRangeDay({ from: d(5), to: null }, d(10))).toEqual({ from: d(5), to: d(10) });
  });
  it("segundo click anterior: invierte para que from <= to", () => {
    expect(pickRangeDay({ from: d(10), to: null }, d(5))).toEqual({ from: d(5), to: d(10) });
  });
  it("mismo día: rango de un día", () => {
    expect(pickRangeDay({ from: d(5), to: null }, d(5))).toEqual({ from: d(5), to: d(5) });
  });
  it("con un rango completo, el click empieza uno nuevo", () => {
    expect(pickRangeDay({ from: d(5), to: d(10) }, d(20))).toEqual({ from: d(20), to: null });
  });
  it("normaliza la hora a medianoche", () => {
    expect(pickRangeDay(EMPTY_RANGE, new Date(2026, 0, 5, 15, 30)).from).toEqual(d(5));
  });
});

describe("rangeDayState", () => {
  const range = { from: d(5), to: d(10) };
  it("extremos e intermedios", () => {
    expect(rangeDayState(d(5), range)).toBe("start");
    expect(rangeDayState(d(10), range)).toBe("end");
    expect(rangeDayState(d(7), range)).toBe("in");
    expect(rangeDayState(d(4), range)).toBeNull();
    expect(rangeDayState(d(11), range)).toBeNull();
  });
  it("rango de un día", () => {
    expect(rangeDayState(d(5), { from: d(5), to: d(5) })).toBe("single");
  });
  it("sólo inicio sin hover: marca el inicio", () => {
    expect(rangeDayState(d(5), { from: d(5), to: null })).toBe("single");
    expect(rangeDayState(d(6), { from: d(5), to: null })).toBeNull();
  });
  it("sólo inicio con hover: previsualiza el rango (en cualquier dirección)", () => {
    const partial = { from: d(5), to: null };
    expect(rangeDayState(d(7), partial, d(9))).toBe("in");
    expect(rangeDayState(d(9), partial, d(9))).toBe("end");
    expect(rangeDayState(d(3), partial, d(2))).toBe("in");
    expect(rangeDayState(d(2), partial, d(2))).toBe("start");
    expect(rangeDayState(d(5), partial, d(2))).toBe("end");
  });
  it("vacío", () => {
    expect(rangeDayState(d(5), EMPTY_RANGE)).toBeNull();
  });
});

describe("formatRange", () => {
  it("dd/mm/aaaa – dd/mm/aaaa", () => {
    expect(formatRange({ from: d(1, 2), to: d(10, 2) })).toBe("01/02/2026 – 10/02/2026");
  });
  // Antes una punta sola se dibujaba SIN separador, indistinguible de un rango a medio llenar.
  // Ahora el separador dice cuál está abierta; el vacío sigue siendo vacío.
  it("una punta sola lleva separador; el vacío sigue vacío", () => {
    expect(formatRange({ from: d(1, 2), to: null })).toBe("01/02/2026 –");
    expect(formatRange(EMPTY_RANGE)).toBe("");
  });
});

describe("maskRangeInput", () => {
  it("reparte 16 dígitos en las dos fechas", () => {
    expect(maskRangeInput("0102202610022026")).toBe("01/02/2026 – 10/02/2026");
  });
  it("mientras se tipea", () => {
    expect(maskRangeInput("0102")).toBe("01/02");
    expect(maskRangeInput("01022026")).toBe("01/02/2026");
    expect(maskRangeInput("010220261")).toBe("01/02/2026 – 1");
  });
  it("reformatea texto ya formateado y corta en 16 dígitos", () => {
    expect(maskRangeInput("01/02/2026 – 10/02/20269")).toBe("01/02/2026 – 10/02/2026");
  });
});

describe("parseRangeText", () => {
  it("rango válido", () => {
    expect(parseRangeText("01/02/2026 – 10/02/2026")).toEqual({ from: d(1, 2), to: d(10, 2) });
  });
  it("invertido: lo ordena", () => {
    expect(parseRangeText("10/02/2026 – 01/02/2026")).toEqual({ from: d(1, 2), to: d(10, 2) });
  });
  it("vacío → null (borrar)", () => {
    expect(parseRangeText("  ")).toBeNull();
  });
  it("incompleto o inválido → undefined (se restaura el anterior)", () => {
    expect(parseRangeText("01/02/2026")).toBeUndefined();
    expect(parseRangeText("31/02/2026 – 10/03/2026")).toBeUndefined();
    expect(parseRangeText("01/02/2026 – 1")).toBeUndefined();
  });
});

describe("isCompleteRange / sameRange", () => {
  it("completo sólo con las dos puntas", () => {
    expect(isCompleteRange({ from: d(1), to: d(2) })).toBe(true);
    expect(isCompleteRange({ from: d(1), to: null })).toBe(false);
  });
  it("compara por día", () => {
    expect(sameRange({ from: d(1), to: d(2) }, { from: d(1), to: new Date(2026, 0, 2, 10) })).toBe(true);
    expect(sameRange({ from: d(1), to: d(2) }, { from: d(1), to: d(3) })).toBe(false);
    expect(sameRange(EMPTY_RANGE, { from: null, to: null })).toBe(true);
  });
});

/* LAS DOS PUNTAS SON INDEPENDIENTES, y eso es el comportamiento, no una opción.
   `KapiDateRange` siempre declaró `{ from: Date | null; to: Date | null }`, o sea cuatro estados.
   El componente sólo producía dos y descartaba en silencio lo que el usuario había elegido: eso era
   el defecto. La regla «tienen que estar las dos» es VALIDACIÓN, y en esta librería la validación
   es de la app, que la anuncia con `required` y `status` del `KapiField`; ningún otro control la
   impone tirando el input. Acá se cubren los cuatro estados, que es donde sale más barato. */

describe("formatRange", () => {
  it("con una sola punta el separador queda visible y dice CUÁL está abierta", () => {
    expect(formatRange({ from: d(1, 2), to: null })).toBe("01/02/2026 –");
    expect(formatRange({ from: null, to: d(10, 2) })).toBe("– 10/02/2026");
  });
  it("las dos puntas y el vacío", () => {
    expect(formatRange({ from: d(1, 2), to: d(10, 2) })).toBe("01/02/2026 – 10/02/2026");
    expect(formatRange(EMPTY_RANGE)).toBe("");
  });
});

describe("parseRangeText", () => {
  it("los cuatro estados por teclado", () => {
    expect(parseRangeText("10/03/2026 –")).toEqual({ from: d(10, 3), to: null });
    expect(parseRangeText("– 10/03/2026")).toEqual({ from: null, to: d(10, 3) });
    expect(parseRangeText("01/03/2026 – 10/03/2026")).toEqual({ from: d(1, 3), to: d(10, 3) });
    expect(parseRangeText("")).toBeNull();
  });
  it("invertido se ordena", () => {
    expect(parseRangeText("10/03/2026 – 01/03/2026")).toEqual({ from: d(1, 3), to: d(10, 3) });
  });
  it("una fecha sin separador es borrador: el separador es lo que da el significado", () => {
    expect(parseRangeText("10/03/2026")).toBeUndefined();
  });
  it("sólo el separador es borrador: vaciar el campo es la forma de no filtrar", () => {
    expect(parseRangeText("–")).toBeUndefined();
    expect(parseRangeText(" - ")).toBeUndefined();
  });
  it("una punta presente pero inválida no se toma por abierta", () => {
    expect(parseRangeText("31/02/2026 –")).toBeUndefined();
    expect(parseRangeText("– 1")).toBeUndefined();
  });
});

describe("maskRangeInput", () => {
  it("conserva el guion tipeado y de qué lado quedó", () => {
    expect(maskRangeInput("10032026-")).toBe("10/03/2026 –");
    expect(maskRangeInput("-10032026")).toBe("– 10/03/2026");
    expect(maskRangeInput("-")).toBe("–");
  });
  it("con las dos puntas vuelve al formato completo", () => {
    expect(maskRangeInput("10/03/2026 – 2")).toBe("10/03/2026 – 2");
    expect(maskRangeInput("10/03/2026 – 20/03/2026")).toBe("10/03/2026 – 20/03/2026");
  });
  it("sin guion reparte los 16 dígitos como siempre: tipear derecho sigue armando el rango", () => {
    expect(maskRangeInput("0102202610022026")).toBe("01/02/2026 – 10/02/2026");
    expect(maskRangeInput("0102")).toBe("01/02");
    expect(maskRangeInput("010220261")).toBe("01/02/2026 – 1");
  });
});

describe("openEndedDay", () => {
  it("el único día del borrador, venga de la punta que venga", () => {
    expect(openEndedDay({ from: d(5), to: null })).toEqual(d(5));
    expect(openEndedDay({ from: null, to: d(5) })).toEqual(d(5));
  });
  it("null con las dos puntas o con ninguna: no hay una punta que dejar abierta", () => {
    expect(openEndedDay({ from: d(5), to: d(10) })).toBeNull();
    expect(openEndedDay(EMPTY_RANGE)).toBeNull();
  });
});

describe("pickRangeDay", () => {
  it("con un `hasta` abierto vigente, el click completa el `desde` en vez de perderlo", () => {
    expect(pickRangeDay({ from: null, to: d(10) }, d(5))).toEqual({ from: d(5), to: d(10) });
    expect(pickRangeDay({ from: null, to: d(5) }, d(10))).toEqual({ from: d(5), to: d(10) });
  });
  it("con un `desde` abierto vigente, el click lo cierra", () => {
    expect(pickRangeDay({ from: d(5), to: null }, d(10))).toEqual({ from: d(5), to: d(10) });
  });
  it("con el rango completo, el click empieza uno nuevo", () => {
    expect(pickRangeDay({ from: d(5), to: d(10) }, d(20))).toEqual({ from: d(20), to: null });
  });
});

describe("rangeInBounds (min/max)", () => {
  it("sin min ni max cualquier rango vale", () => {
    expect(rangeInBounds({ from: d(1, 1, 1990), to: d(1, 1, 2990) })).toBe(true);
  });

  it("cada punta presente tiene que caer en [min, max]; una punta abierta no cuenta", () => {
    const min = d(10);
    const max = d(20);
    expect(rangeInBounds({ from: d(10), to: d(20) }, min, max)).toBe(true);
    expect(rangeInBounds({ from: d(12), to: null }, min, max)).toBe(true);
    expect(rangeInBounds({ from: null, to: d(15) }, min, max)).toBe(true);
    expect(rangeInBounds({ from: d(9), to: d(15) }, min, max)).toBe(false);
    expect(rangeInBounds({ from: d(12), to: d(21) }, min, max)).toBe(false);
    expect(rangeInBounds({ from: null, to: d(25) }, min, max)).toBe(false);
  });
});
