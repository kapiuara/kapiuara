import { describe, expect, it } from "vitest";
import {
  estimateTooltipWidth,
  physicalTooltipSide,
  resolveTooltipSide,
  tooltipShift,
  tooltipAnchor,
  tooltipDescribedBy
} from "./KapiTooltip";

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
  // Pins de regresión (T14): pegado a los bordes el punto no se acota (el CSS corre la burbuja desde ahí).
  it("pegado al borde izquierdo o superior el punto puede quedar negativo, sin acotar", () => {
    const edge = { top: 3, bottom: 23, left: 4, right: 24 };
    expect(tooltipAnchor("left", edge)).toEqual({ x: -6, y: 13 });
    expect(tooltipAnchor("top", edge)).toEqual({ x: 14, y: -5 });
  });
  it("pegado al borde derecho o inferior tampoco se acota", () => {
    const edge = { top: 790, bottom: 810, left: 1270, right: 1290 };
    expect(tooltipAnchor("right", edge)).toEqual({ x: 1300, y: 800 });
    expect(tooltipAnchor("bottom", edge)).toEqual({ x: 1280, y: 818 });
  });
  it("acepta un DOMRect real (lados como getters del prototipo, no propiedades propias)", () => {
    class RectLike {
      get top() {
        return 100;
      }
      get bottom() {
        return 140;
      }
      get left() {
        return 20;
      }
      get right() {
        return 64;
      }
    }
    expect(tooltipAnchor("right", new RectLike())).toEqual({ x: 74, y: 120 });
    expect(tooltipAnchor("top", new RectLike())).toEqual({ x: 42, y: 92 });
  });
  it("con coordenadas fraccionarias conserva el punto exacto (el redondeo es del componente)", () => {
    const frac = { top: 10.5, bottom: 31.25, left: 7.25, right: 40.75 };
    expect(tooltipAnchor("right", frac)).toEqual({ x: 50.75, y: 20.875 });
    expect(tooltipAnchor("top", frac)).toEqual({ x: 24, y: 2.5 });
  });
});

describe("physicalTooltipSide", () => {
  it("start/end siguen la dirección: end es la derecha en LTR y la izquierda en RTL", () => {
    expect(physicalTooltipSide("end", "ltr")).toBe("right");
    expect(physicalTooltipSide("start", "ltr")).toBe("left");
    expect(physicalTooltipSide("end", "rtl")).toBe("left");
    expect(physicalTooltipSide("start", "rtl")).toBe("right");
  });
  it("los lados físicos y los verticales pasan tal cual en las dos direcciones", () => {
    expect(physicalTooltipSide("right", "rtl")).toBe("right");
    expect(physicalTooltipSide("left", "rtl")).toBe("left");
    expect(physicalTooltipSide("top", "rtl")).toBe("top");
    expect(physicalTooltipSide("bottom", "ltr")).toBe("bottom");
  });
});

describe("narrow screens", () => {
  it("goes above when it fits on neither side, or below when there is no room above", () => {
    const bar = { left: 93, right: 338 };
    expect(resolveTooltipSide("right", { ...bar, top: 380, bottom: 420 }, "Pasivo: 99,754%", 369, 780)).toBe(
      "top"
    );
    expect(resolveTooltipSide("right", { ...bar, top: 20, bottom: 60 }, "Pasivo: 99,754%", 369, 780)).toBe(
      "bottom"
    );
  });
  it("shifts a centered bubble back into the window, and leaves the ones that fit", () => {
    expect(tooltipShift(30, 200, 360)).toBe(78); // 100 + 8 - 30
    expect(tooltipShift(340, 200, 360)).toBe(-88); // 360 - 8 - 100 - 340
    expect(tooltipShift(180, 200, 360)).toBe(0);
    expect(tooltipShift(180, 344, 360)).toBe(0);
  });
});
