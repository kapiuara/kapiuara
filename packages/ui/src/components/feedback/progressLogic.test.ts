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
    expect(progressClasses()).toBe("kapiuara-progress kapiuara-progress--primary");
  });
  it("circle, tono, tamaño y className", () => {
    expect(progressClasses({ variant: "circle", tone: "danger", size: "lg", className: "x" })).toBe(
      "kapiuara-progress kapiuara-progress--circle kapiuara-progress--danger kapiuara-progress--lg x"
    );
  });
});
