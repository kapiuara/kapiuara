import { describe, expect, it } from "vitest";
import { isRailSeparator, railClasses, railItemClasses, railShowsTooltip } from "./railLogic";

describe("railLogic", () => {
  it("detecta separadores", () => {
    expect(isRailSeparator({ separator: true })).toBe(true);
    expect(isRailSeparator({ id: "a", label: "A", icon: null })).toBe(false);
  });
  it("clases del rail por variante", () => {
    expect(railClasses()).toBe("capy-rail");
    expect(railClasses({ variant: "labeled" })).toBe("capy-rail");
    expect(railClasses({ variant: "compact" })).toBe("capy-rail capy-rail--compact");
  });
  it("clases del ítem", () => {
    expect(railItemClasses()).toBe("capy-rail__item");
    expect(railItemClasses({ active: true, link: true })).toBe(
      "capy-rail__item capy-rail__item--on capy-rail__item--link"
    );
  });
  it("tooltip sólo en compact", () => {
    expect(railShowsTooltip()).toBe(false);
    expect(railShowsTooltip("labeled")).toBe(false);
    expect(railShowsTooltip("compact")).toBe(true);
  });
});
