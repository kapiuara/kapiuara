import { describe, expect, it } from "vitest";
import { pageHeaderActionsInView, pageHeaderBox, pageHeaderSpacerHeight } from "./pageHeaderLogic";

describe("pageHeaderSpacerHeight", () => {
  it("devuelve lo que el header perdió al colapsar", () => {
    expect(pageHeaderSpacerHeight(100, 53)).toBe(47);
  });
  it("es 0 si el header no cambió de alto", () => {
    expect(pageHeaderSpacerHeight(100, 100)).toBe(0);
  });
  it("es 0 si el actual supera al expandido (nunca negativo)", () => {
    expect(pageHeaderSpacerHeight(53, 100)).toBe(0);
  });
  it("es 0 sin layout (jsdom mide todo en 0)", () => {
    expect(pageHeaderSpacerHeight(0, 0)).toBe(0);
    expect(pageHeaderSpacerHeight(0, 53)).toBe(0);
  });
  it("ignora valores negativos y no finitos", () => {
    expect(pageHeaderSpacerHeight(-10, 5)).toBe(0);
    expect(pageHeaderSpacerHeight(100, -20)).toBe(100);
    expect(pageHeaderSpacerHeight(Number.NaN, 53)).toBe(0);
    expect(pageHeaderSpacerHeight(100, Number.NaN)).toBe(100);
  });
});

describe("pageHeaderBox", () => {
  const heights = { expanded: 100, collapsed: 53 };

  it("expandido: alto natural y sin reserva", () => {
    expect(pageHeaderBox(heights, false)).toEqual({ height: 100, reserve: 0 });
  });
  it("colapsado: alto compacto y reserva de lo perdido", () => {
    expect(pageHeaderBox(heights, true)).toEqual({ height: 53, reserve: 47 });
  });
  it("invariante: alto + reserva = alto expandido en los dos estados", () => {
    for (const isCollapsed of [false, true]) {
      const box = pageHeaderBox(heights, isCollapsed);
      expect((box.height ?? 0) + box.reserve).toBe(heights.expanded);
    }
  });
  it("sin alto expandido no impone nada", () => {
    expect(pageHeaderBox({ expanded: 0, collapsed: 53 }, true)).toEqual({ height: null, reserve: 0 });
    expect(pageHeaderBox({ expanded: 0, collapsed: 53 }, false)).toEqual({ height: null, reserve: 0 });
  });
  it("sin alto colapsado no impone nada", () => {
    expect(pageHeaderBox({ expanded: 100, collapsed: 0 }, true)).toEqual({ height: null, reserve: 0 });
    expect(pageHeaderBox({ expanded: 100, collapsed: 0 }, false)).toEqual({ height: null, reserve: 0 });
  });
  it("valores no finitos o negativos cuentan como falta de medición", () => {
    expect(pageHeaderBox({ expanded: Number.NaN, collapsed: 53 }, true).height).toBeNull();
    expect(pageHeaderBox({ expanded: 100, collapsed: Number.POSITIVE_INFINITY }, true).height).toBeNull();
    expect(pageHeaderBox({ expanded: -5, collapsed: 53 }, false).height).toBeNull();
  });
  it("si el compacto supera al expandido no hay reserva negativa", () => {
    const box = pageHeaderBox({ expanded: 50, collapsed: 80 }, true);
    expect(box.reserve).toBe(0);
  });
});

describe("pageHeaderActionsInView", () => {
  const base = { widths: [100, 100, 100], gap: 10, more: 40, narrow: false };
  it("keeps every action when they fit", () => {
    expect(pageHeaderActionsInView({ ...base, available: 320 })).toBe(3);
  });
  it("keeps the last ones that fit next to the ⋯ button (no action wraps alone)", () => {
    expect(pageHeaderActionsInView({ ...base, available: 300 })).toBe(2);
  });
  it("never fewer than one, and only one on a narrow header", () => {
    expect(pageHeaderActionsInView({ ...base, available: 50 })).toBe(1);
    expect(pageHeaderActionsInView({ ...base, available: 2000, narrow: true })).toBe(1);
  });
  it("without a measure (no layout) every action stays", () => {
    expect(pageHeaderActionsInView({ ...base, available: 0 })).toBe(3);
  });
  it("a single action always stays, even narrow", () => {
    expect(pageHeaderActionsInView({ ...base, widths: [100], available: 10, narrow: true })).toBe(1);
  });
});
