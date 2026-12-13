import { describe, expect, it } from "vitest";
import { circleDash, clampPercent, formatPercent, progressClasses } from "./progressLogic";

describe("clampPercent", () => {
  it.each([
    [50, 50],
    [0, 0],
    [100, 100],
    [-5, 0],
    [140, 100],
    [33.3, 33.3],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 100],
    [Number.NEGATIVE_INFINITY, 0]
  ])("%s -> %s", (input, out) => {
    expect(clampPercent(input)).toBe(out);
  });
});

describe("formatPercent", () => {
  it("redondea y clampa", () => {
    expect(formatPercent(41.6)).toBe("42%");
    expect(formatPercent(250)).toBe("100%");
    expect(formatPercent(-1)).toBe("0%");
  });
  it("sin opciones la salida de siempre no cambia: entero, sin espacio, sin depender del locale", () => {
    expect(formatPercent(93.94)).toBe("94%");
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(100)).toBe("100%");
    expect(formatPercent(Number.NaN)).toBe("0%");
    expect(formatPercent(12.5)).toBe("13%");
  });
  it("con opciones usa Intl.NumberFormat de porcentaje: decimales y separador del locale", () => {
    expect(formatPercent(93.94, { maximumFractionDigits: 1 })).toBe("93,9\u00a0%");
    // El espacio antes del signo es del CLDR de cada locale (es-AR no lo lleva en el ICU de Node 24):
    // se compara contra Intl mismo, no contra una cadena fija.
    expect(formatPercent(93.94, { locale: "es-AR", maximumFractionDigits: 1 })).toBe(
      new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 1 }).format(0.9394)
    );
    expect(formatPercent(93.94, { locale: "es-AR", maximumFractionDigits: 1 })).toMatch(/^93,9\u00a0?%$/);
    expect(formatPercent(93.94, { locale: "en-US", maximumFractionDigits: 1 })).toBe("93.9%");
    expect(formatPercent(93, { maximumFractionDigits: 1 })).toBe("93\u00a0%");
    expect(formatPercent(93, { minimumFractionDigits: 1, maximumFractionDigits: 1 })).toBe("93,0\u00a0%");
    expect(formatPercent(41.6, { locale: "es-ES" })).toBe("42\u00a0%");
  });
  it("con opciones también clampa a 0–100", () => {
    expect(formatPercent(250, { maximumFractionDigits: 1 })).toBe("100\u00a0%");
    expect(formatPercent(-3, { locale: "en-US" })).toBe("0%");
  });
});

describe("circleDash", () => {
  it("0% deja el anillo vacío, 100% lo completa", () => {
    const empty = circleDash(0, 10);
    const full = circleDash(100, 10);
    expect(empty.offset).toBeCloseTo(empty.circumference);
    expect(full.offset).toBeCloseTo(0);
  });
  it("50% oculta la mitad", () => {
    const { circumference, offset } = circleDash(50, 10);
    expect(offset).toBeCloseTo(circumference / 2);
  });
  it("valores fuera de rango se clampan", () => {
    expect(circleDash(300, 10).offset).toBeCloseTo(0);
  });
});

describe("progressClasses", () => {
  it("default: primary, md, barra", () => {
    expect(progressClasses()).toBe("kapi-progress kapi-progress--primary kapi-progress--md");
  });
  it("circle, tono, tamaño y className", () => {
    expect(progressClasses({ variant: "circle", tone: "danger", size: "lg", className: "x" })).toBe(
      "kapi-progress kapi-progress--circle kapi-progress--danger kapi-progress--lg x"
    );
  });
});
