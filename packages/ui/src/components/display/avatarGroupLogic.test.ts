import { describe, expect, it } from "vitest";
import { avatarOverlapPx, overflowLabel, splitAvatarGroup } from "./avatarGroupLogic";

describe("splitAvatarGroup", () => {
  it("shows everything when within max", () => {
    expect(splitAvatarGroup([1, 2, 3], 4)).toEqual({ visible: [1, 2, 3], overflow: 0 });
  });
  it("caps and counts the overflow", () => {
    expect(splitAvatarGroup([1, 2, 3, 4, 5, 6, 7], 4)).toEqual({ visible: [1, 2, 3, 4], overflow: 3 });
  });
  it("never replaces a single hidden item with +1", () => {
    expect(splitAvatarGroup([1, 2, 3, 4, 5], 4)).toEqual({ visible: [1, 2, 3, 4, 5], overflow: 0 });
  });
  it("max 0 hides all and reports the total", () => {
    expect(splitAvatarGroup([1, 2], 0)).toEqual({ visible: [], overflow: 2 });
  });
  it("floors and clamps odd max values", () => {
    expect(splitAvatarGroup([1, 2, 3, 4, 5, 6], 2.9).visible).toEqual([1, 2]);
    expect(splitAvatarGroup([1, 2], -3)).toEqual({ visible: [], overflow: 2 });
  });
  it("handles an empty list", () => {
    expect(splitAvatarGroup([], 4)).toEqual({ visible: [], overflow: 0 });
  });
});

describe("overflowLabel", () => {
  it("prefixes + and collapses above 99", () => {
    expect(overflowLabel(3)).toBe("+3");
    expect(overflowLabel(99)).toBe("+99");
    expect(overflowLabel(100)).toBe("99+");
  });
});

describe("avatarOverlapPx", () => {
  it("scales with size", () => {
    expect(avatarOverlapPx(36)).toBe(8);
    expect(avatarOverlapPx(48)).toBe(11);
  });
});
