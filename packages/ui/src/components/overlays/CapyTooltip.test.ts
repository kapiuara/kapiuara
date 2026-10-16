import { describe, expect, it } from "vitest";
import { estimateTooltipWidth, resolveTooltipSide } from "./CapyTooltip";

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
  it("bottom resuelve en el eje vertical (fiel al original)", () => {
    expect(resolveTooltipSide("bottom", { top: 200, right: 0 }, "Hola", 1200)).toBe("top");
  });
});
