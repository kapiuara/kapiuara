import { describe, expect, it } from "vitest";
import { DEFAULT_DATE_PATTERN, datePatternFor, formatValue, maskInput, parseText } from "./datePickerLogic";
import { formatRange, maskRangeInput, parseRangeText, rangePlaceholder } from "./dateRangeLogic";

const D = new Date(2026, 2, 9, 14, 5);

describe("datePatternFor (formato de texto según el locale)", () => {
  it("sin locale o en castellano queda dd/mm/aaaa", () => {
    expect(datePatternFor(undefined)).toEqual(DEFAULT_DATE_PATTERN);
    expect(datePatternFor("es")).toEqual(DEFAULT_DATE_PATTERN);
    expect(datePatternFor("es-AR")).toEqual(DEFAULT_DATE_PATTERN);
    expect(DEFAULT_DATE_PATTERN).toEqual({
      order: ["d", "m", "y"],
      separator: "/",
      placeholder: "dd/mm/aaaa"
    });
  });
  it("sale de Intl.DateTimeFormat#formatToParts: orden y separador del locale", () => {
    expect(datePatternFor("en-US")).toEqual({
      order: ["m", "d", "y"],
      separator: "/",
      placeholder: "mm/dd/yyyy"
    });
    expect(datePatternFor("de")).toEqual({
      order: ["d", "m", "y"],
      separator: ".",
      placeholder: "dd.mm.yyyy"
    });
    expect(datePatternFor("ja")).toEqual({
      order: ["y", "m", "d"],
      separator: "/",
      placeholder: "yyyy/mm/dd"
    });
  });
  it("saca las marcas de dirección del separador (árabe) y no rompe con un locale inválido", () => {
    expect(datePatternFor("ar").separator).toBe("/");
    expect(datePatternFor("no es un locale!!")).toEqual(DEFAULT_DATE_PATTERN);
  });
});

describe("formato, máscara y parseo con el patrón", () => {
  const us = datePatternFor("en-US");
  const ja = datePatternFor("ja");

  it("castellano sin cambios (el patrón por omisión es el de siempre)", () => {
    expect(formatValue(D, "datetime")).toBe("09/03/2026 14:05");
    expect(maskInput("09032026", "date")).toBe("09/03/2026");
    expect(parseText("09/03/2026", "date")).toEqual(new Date(2026, 2, 9));
    expect(formatRange({ from: D, to: null })).toBe("09/03/2026 –");
    expect(rangePlaceholder()).toBe("dd/mm/aaaa – dd/mm/aaaa");
  });
  it("en-US: mes primero al mostrar, enmascarar y parsear", () => {
    expect(formatValue(D, "date", us)).toBe("03/09/2026");
    expect(formatValue(D, "datetime", us)).toBe("03/09/2026 14:05");
    expect(maskInput("03092026", "date", us)).toBe("03/09/2026");
    expect(parseText("03/09/2026", "date", null, new Date(), us)).toEqual(new Date(2026, 2, 9));
    expect(parseText("13/09/2026", "date", null, new Date(), us)).toBeUndefined();
  });
  it("ja: año primero (4 dígitos, después mes y día)", () => {
    expect(formatValue(D, "date", ja)).toBe("2026/03/09");
    expect(maskInput("2026030", "date", ja)).toBe("2026/03/0");
    expect(parseText("2026/03/09", "date", null, new Date(), ja)).toEqual(new Date(2026, 2, 9));
  });
  it("rango con un separador de guion (nl): el guion del rango sigue siendo la raya", () => {
    const nl = datePatternFor("nl");
    expect(nl.separator).toBe("-");
    const range = { from: new Date(2026, 2, 9), to: new Date(2026, 2, 20) };
    expect(formatRange(range, nl)).toBe("09-03-2026 – 20-03-2026");
    expect(parseRangeText("09-03-2026 – 20-03-2026", nl)).toEqual(range);
    expect(maskRangeInput("0903202620032026", nl)).toBe("09-03-2026 – 20-03-2026");
    expect(rangePlaceholder(nl)).toBe("dd-mm-yyyy – dd-mm-yyyy");
  });
});
