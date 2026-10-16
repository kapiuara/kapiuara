import { describe, expect, it } from "vitest";
import type { CapyContextMenuItem } from "./CapyContextMenu";
import { actionableIndexes, clampMenuLeft, nextMenuIndex, placeActionMenu } from "./menuButtonLogic";

const items: CapyContextMenuItem[] = [{ label: "A" }, { sep: true }, { label: "B" }, { label: "C" }];

describe("nextMenuIndex", () => {
  it("lists only actionable indexes", () => {
    expect(actionableIndexes(items)).toEqual([0, 2, 3]);
  });
  it("skips separators going forward and wraps", () => {
    expect(nextMenuIndex(0, "next", items)).toBe(2);
    expect(nextMenuIndex(3, "next", items)).toBe(0);
  });
  it("skips separators going back and wraps", () => {
    expect(nextMenuIndex(2, "prev", items)).toBe(0);
    expect(nextMenuIndex(0, "prev", items)).toBe(3);
  });
  it("starts at the edges when nothing is focused", () => {
    expect(nextMenuIndex(-1, "next", items)).toBe(0);
    expect(nextMenuIndex(-1, "prev", items)).toBe(3);
  });
  it("supports first/last and empty menus", () => {
    expect(nextMenuIndex(2, "first", items)).toBe(0);
    expect(nextMenuIndex(0, "last", items)).toBe(3);
    expect(nextMenuIndex(-1, "next", [{ sep: true }])).toBe(-1);
  });
});

describe("placeActionMenu", () => {
  const rect = { top: 100, bottom: 130, left: 40 };
  it("opens below when it fits", () => {
    expect(placeActionMenu(rect, 200, 800)).toEqual({ top: 136, left: 40, placement: "bottom" });
  });
  it("flips up when below does not fit and above has more room", () => {
    const r = { top: 600, bottom: 630, left: 10 };
    expect(placeActionMenu(r, 300, 700)).toEqual({ top: 294, left: 10, placement: "top" });
  });
  it("stays below when neither side fits but below is larger", () => {
    expect(placeActionMenu(rect, 900, 800).placement).toBe("bottom");
  });
  it("honors preferred up when it fits", () => {
    expect(placeActionMenu({ top: 400, bottom: 430, left: 0 }, 200, 800, 6, "up").placement).toBe("top");
  });
  it("falls back to down when up does not fit and below has more room", () => {
    expect(placeActionMenu(rect, 200, 800, 6, "up").placement).toBe("bottom");
  });
});

describe("clampMenuLeft", () => {
  it("keeps the left when it fits", () => {
    expect(clampMenuLeft(100, 220, 1400)).toBe(100);
  });
  it("shifts left when overflowing the right edge", () => {
    expect(clampMenuLeft(1273, 220, 1400)).toBe(1172);
  });
  it("never goes below the margin", () => {
    expect(clampMenuLeft(-50, 220, 1400)).toBe(8);
  });
});
