import { describe, expect, it } from "vitest";
import {
  estimateTooltipWidth,
  resolveTooltipSide,
  tooltipAnchor,
  tooltipDescribedBy
} from "./KapiuaraTooltip";

describe("estimateTooltipWidth", () => {
  it("crece con el largo del texto", () => {
    expect(estimateTooltipWidth("abc")).toBe(3 * 7 + 28);
  });
  it("topea en 280", () => {
    expect(estimateTooltipWidth("x".repeat(100))).toBe(280);
  });
});

describe("resolveTooltipSide", () => {
  it("right se mantiene si entra", () => {
    expect(resolveTooltipSide("right", { top: 100, right: 100 }, "Hola", 1200)).toBe("right");
  });
  it("right flipea a left si no entra", () => {
    expect(resolveTooltipSide("right", { top: 100, right: 1190 }, "Hola", 1200)).toBe("left");
  });
  it("top se mantiene si hay 44px arriba", () => {
    expect(resolveTooltipSide("top", { top: 44, right: 0 }, "Hola", 1200)).toBe("top");
  });
  it("top flipea a bottom pegado al borde superior", () => {
    expect(resolveTooltipSide("top", { top: 43, right: 0 }, "Hola", 1200)).toBe("bottom");
  });
  it("bottom se respeta si hay lugar abajo (antes colapsaba a top)", () => {
    expect(resolveTooltipSide("bottom", { top: 200, bottom: 230, right: 0 }, "Hola", 1200, 800)).toBe(
      "bottom"
    );
  });
  it("bottom flipea a top pegado al borde inferior", () => {
    expect(resolveTooltipSide("bottom", { top: 760, bottom: 790, right: 0 }, "Hola", 1200, 800)).toBe("top");
  });
  it("left se respeta si entra a la izquierda (antes colapsaba a right)", () => {
    expect(resolveTooltipSide("left", { top: 100, left: 300, right: 400 }, "Hola", 1200)).toBe("left");
  });
  it("left flipea a right pegado al borde izquierdo", () => {
    expect(resolveTooltipSide("left", { top: 100, left: 20, right: 60 }, "Hola", 1200)).toBe("right");
  });
});

describe("tooltipDescribedBy", () => {
  it("suma el id del tooltip al aria-describedby del disparador", () => {
    expect(tooltipDescribedBy("help-1", "tip-1")).toBe("help-1 tip-1");
  });
  it("usa solo el del tooltip si el disparador no tenía", () => {
    expect(tooltipDescribedBy(undefined, "tip-1")).toBe("tip-1");
  });
  it("no repite el id si ya estaba", () => {
    expect(tooltipDescribedBy("tip-1", "tip-1")).toBe("tip-1");
  });
  it("ignora valores que no son string", () => {
    expect(tooltipDescribedBy(42, "tip-1")).toBe("tip-1");
  });
});

describe("tooltipAnchor", () => {
  const rect = { top: 100, bottom: 140, left: 20, right: 64 };
  it("punto de la burbuja en coordenadas de viewport según el lado (sale de cualquier overflow)", () => {
    expect(tooltipAnchor("right", rect)).toEqual({ x: 74, y: 120 });
    expect(tooltipAnchor("left", rect)).toEqual({ x: 10, y: 120 });
    expect(tooltipAnchor("top", rect)).toEqual({ x: 42, y: 92 });
    expect(tooltipAnchor("bottom", rect)).toEqual({ x: 42, y: 148 });
  });
});
