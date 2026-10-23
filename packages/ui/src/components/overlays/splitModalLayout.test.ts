import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASIDE_WIDTH,
  resolveAsideWidth,
  resolvePanelOrder,
  splitModalClasses
} from "./splitModalLayout";

describe("resolvePanelOrder", () => {
  it("defaults to aside on the left", () => {
    expect(resolvePanelOrder()).toEqual(["aside", "main"]);
    expect(resolvePanelOrder("left")).toEqual(["aside", "main"]);
  });
  it("puts the aside after the main card on the right", () => {
    expect(resolvePanelOrder("right")).toEqual(["main", "aside"]);
  });
});

describe("resolveAsideWidth", () => {
  it("falls back to the default", () => {
    expect(resolveAsideWidth(undefined)).toBe(DEFAULT_ASIDE_WIDTH);
    expect(resolveAsideWidth(0)).toBe(DEFAULT_ASIDE_WIDTH);
    expect(resolveAsideWidth("  ")).toBe(DEFAULT_ASIDE_WIDTH);
  });
  it("normalizes numbers and numeric strings to px", () => {
    expect(resolveAsideWidth(420)).toBe("420px");
    expect(resolveAsideWidth("300")).toBe("300px");
  });
  it("keeps CSS expressions as-is", () => {
    expect(resolveAsideWidth("min(40rem, 90vw)")).toBe("min(40rem, 90vw)");
  });
});

describe("splitModalClasses", () => {
  it("adds the side modifier", () => {
    expect(splitModalClasses()).toBe("kapiuara-splitmodal kapiuara-splitmodal--left");
    expect(splitModalClasses("right")).toBe("kapiuara-splitmodal kapiuara-splitmodal--right");
  });
});
