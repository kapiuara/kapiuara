import { describe, expect, it } from "vitest";
import {
  collapsedFromIntersection,
  DEFAULT_ROOT_MARGIN,
  isNonScrollingRoot,
  normalizeRootMargin
} from "./scrollCollapseLogic";

describe("collapsedFromIntersection", () => {
  it("centinela visible → no colapsado", () => {
    expect(collapsedFromIntersection(true)).toBe(false);
  });
  it("centinela fuera de vista → colapsado", () => {
    expect(collapsedFromIntersection(false)).toBe(true);
  });
});

describe("normalizeRootMargin", () => {
  it("usa el valor por defecto si falta o está vacío", () => {
    expect(normalizeRootMargin()).toBe(DEFAULT_ROOT_MARGIN);
    expect(normalizeRootMargin("   ")).toBe(DEFAULT_ROOT_MARGIN);
  });
  it("recorta espacios", () => {
    expect(normalizeRootMargin(" 10px 0px ")).toBe("10px 0px");
  });
});

describe("isNonScrollingRoot", () => {
  it("sólo `visible` queda afuera: los demás pueden scrollear o recortar", () => {
    expect(isNonScrollingRoot("visible")).toBe(true);
    for (const value of ["auto", "scroll", "hidden", "clip", ""])
      expect(isNonScrollingRoot(value)).toBe(false);
  });
});
