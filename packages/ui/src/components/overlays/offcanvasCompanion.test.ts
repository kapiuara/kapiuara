import { describe, expect, it } from "vitest";
import {
  DEFAULT_COMPANION_WIDTH,
  companionDockClasses,
  isCompanionActive,
  resolveCompanionOrder,
  resolveCompanionWidth,
  supportsCompanion
} from "./offcanvasCompanion";

describe("resolveCompanionOrder", () => {
  it("puts the companion left of a right drawer (default edge)", () => {
    expect(resolveCompanionOrder("right")).toEqual(["companion", "main"]);
  });
  it("puts the companion right of a left drawer", () => {
    expect(resolveCompanionOrder("left")).toEqual(["main", "companion"]);
  });
});

describe("resolveCompanionWidth", () => {
  it("falls back to the default", () => {
    expect(resolveCompanionWidth(undefined)).toBe(DEFAULT_COMPANION_WIDTH);
    expect(resolveCompanionWidth(0)).toBe(DEFAULT_COMPANION_WIDTH);
    expect(resolveCompanionWidth(" ")).toBe(DEFAULT_COMPANION_WIDTH);
  });
  it("normalizes numbers and numeric strings to px", () => {
    expect(resolveCompanionWidth(360)).toBe("360px");
    expect(resolveCompanionWidth("320")).toBe("320px");
  });
  it("keeps CSS expressions as-is", () => {
    expect(resolveCompanionWidth("30vw")).toBe("30vw");
  });
});

describe("supportsCompanion / isCompanionActive", () => {
  it("supports only left and right", () => {
    expect(supportsCompanion("left")).toBe(true);
    expect(supportsCompanion("right")).toBe(true);
    expect(supportsCompanion("top")).toBe(false);
    expect(supportsCompanion("bottom")).toBe(false);
  });
  it("is active only when open on a horizontal side", () => {
    expect(isCompanionActive("right", { open: true })).toBe(true);
    expect(isCompanionActive("right", { open: false })).toBe(false);
    expect(isCompanionActive("right", undefined)).toBe(false);
    expect(isCompanionActive("top", { open: true })).toBe(false);
    expect(isCompanionActive("bottom", { open: true })).toBe(false);
  });
});

describe("companionDockClasses", () => {
  it("adds the companion modifier only when active", () => {
    expect(companionDockClasses(false)).toBe("kapiuara-offc__dock");
    expect(companionDockClasses(true)).toBe("kapiuara-offc__dock kapiuara-offc__dock--companion");
  });
});
