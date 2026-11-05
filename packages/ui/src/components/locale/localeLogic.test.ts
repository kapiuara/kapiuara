import { describe, expect, it } from "vitest";
import { DEFAULT_KAPI_LOCALE, resolveFormatLocale, weekStartForLocale } from "./localeLogic";

describe("resolveFormatLocale", () => {
  it("sin locale usa el default (es), como hasta ahora", () => {
    expect(DEFAULT_KAPI_LOCALE).toBe("es");
    expect(resolveFormatLocale(undefined)).toBe("es");
  });

  it("un locale válido pasa canonicalizado", () => {
    expect(resolveFormatLocale("en-us")).toBe("en-US");
    expect(resolveFormatLocale("es-AR")).toBe("es-AR");
  });

  it("un locale inválido no rompe: vuelve al default", () => {
    expect(resolveFormatLocale("no válido")).toBe("es");
  });
});

describe("weekStartForLocale", () => {
  it("sin locale arranca el lunes (comportamiento previo)", () => {
    expect(weekStartForLocale(undefined)).toBe(1);
  });

  it("castellano: lunes", () => {
    expect(weekStartForLocale("es")).toBe(1);
    expect(weekStartForLocale("es-AR")).toBe(1);
  });

  it("en-US arranca el domingo y ar el sábado (0 = domingo, como Date#getDay)", () => {
    expect(weekStartForLocale("en-US")).toBe(0);
    expect(weekStartForLocale("ar")).toBe(6);
    expect(weekStartForLocale("en-GB")).toBe(1);
  });

  it("un locale inválido vuelve al lunes", () => {
    expect(weekStartForLocale("no válido")).toBe(1);
  });
});
