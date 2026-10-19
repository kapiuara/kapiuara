import { describe, expect, it } from "vitest";
import {
  EMPTY_RANGE,
  formatRange,
  isCompleteRange,
  maskRangeInput,
  parseRangeText,
  pickRangeDay,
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
  it("incompleto o vacío", () => {
    expect(formatRange({ from: d(1, 2), to: null })).toBe("01/02/2026");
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
