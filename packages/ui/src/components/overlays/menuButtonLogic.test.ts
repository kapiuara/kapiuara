import { describe, expect, it } from "vitest";
import type { KapiuaraMenuItem } from "./KapiuaraContextMenu";
import {
  actionableIndexes,
  clampMenuLeft,
  estimateMenuHeight,
  MENU_HEADER_HEIGHT,
  MENU_ITEM_HEIGHT,
  MENU_PADDING,
  MENU_SEP_HEIGHT,
  nextMenuIndex,
  placeActionMenu
} from "./menuButtonLogic";

const items: KapiuaraMenuItem[] = [
  { label: "A" },
  { sep: true },
  { header: "H" },
  { label: "B" },
  { label: "C" }
];

describe("nextMenuIndex", () => {
  it("lists only actionable indexes", () => {
    expect(actionableIndexes(items)).toEqual([0, 3, 4]);
  });
  it("skips separators and headers going forward and wraps", () => {
    expect(nextMenuIndex(0, "next", items)).toBe(3);
    expect(nextMenuIndex(4, "next", items)).toBe(0);
  });
  it("skips separators and headers going back and wraps", () => {
    expect(nextMenuIndex(3, "prev", items)).toBe(0);
    expect(nextMenuIndex(0, "prev", items)).toBe(4);
  });
  it("starts at the edges when nothing is focused", () => {
    expect(nextMenuIndex(-1, "next", items)).toBe(0);
    expect(nextMenuIndex(-1, "prev", items)).toBe(4);
  });
  it("supports first/last and empty menus", () => {
    expect(nextMenuIndex(3, "first", items)).toBe(0);
    expect(nextMenuIndex(0, "last", items)).toBe(4);
    expect(nextMenuIndex(-1, "next", [{ sep: true }, { header: "H" }])).toBe(-1);
  });
  it("skips disabled items like separators", () => {
    const withDisabled: KapiuaraMenuItem[] = [{ label: "A" }, { label: "B", disabled: true }, { label: "C" }];
    expect(actionableIndexes(withDisabled)).toEqual([0, 2]);
    expect(nextMenuIndex(0, "next", withDisabled)).toBe(2);
    expect(nextMenuIndex(2, "prev", withDisabled)).toBe(0);
    expect(nextMenuIndex(-1, "next", [{ label: "X", disabled: true }])).toBe(-1);
  });
});

describe("placeActionMenu", () => {
  const vp = { width: 1400, height: 800 };
  const menu = { width: 220, height: 200 };
  const rect = { top: 100, bottom: 130, left: 40, right: 140 };
  it("left-aligns when the button is on the left", () => {
    expect(placeActionMenu(rect, menu, vp)).toEqual({
      top: 136,
      left: 40,
      placement: "bottom",
      align: "left"
    });
  });
  it("right-aligns to the button when it is on the right", () => {
    const r = { top: 100, bottom: 130, left: 1280, right: 1380 };
    expect(placeActionMenu(r, menu, vp)).toEqual({
      top: 136,
      left: 1160,
      placement: "bottom",
      align: "right"
    });
  });
  it("right-aligns when left-align would overflow the right edge", () => {
    const r = { top: 100, bottom: 130, left: 600, right: 700 };
    const wide = { width: 650, height: 200 };
    expect(placeActionMenu(r, wide, { width: 1000, height: 800 }).align).toBe("right");
  });
  it("falls back to left-align when right-align would overflow the left edge", () => {
    const r = { top: 100, bottom: 130, left: 10, right: 60 };
    expect(placeActionMenu(r, menu, { width: 100, height: 800 }).align).toBe("left");
  });
  it("flips up when below does not fit and above has more room", () => {
    const r = { top: 600, bottom: 630, left: 10, right: 110 };
    expect(placeActionMenu(r, { width: 220, height: 300 }, { width: 1400, height: 700 })).toEqual({
      top: 294,
      left: 10,
      placement: "top",
      align: "left"
    });
  });
  it("stays below when neither side fits but below is larger", () => {
    expect(placeActionMenu(rect, { width: 220, height: 900 }, vp).placement).toBe("bottom");
  });
  it("honors preferred up when it fits", () => {
    const r = { top: 400, bottom: 430, left: 0, right: 100 };
    expect(placeActionMenu(r, menu, vp, 6, "up").placement).toBe("top");
  });
  it("falls back to down when up does not fit and below has more room", () => {
    expect(placeActionMenu(rect, menu, vp, 6, "up").placement).toBe("bottom");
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

describe("estimateMenuHeight", () => {
  it("empty list is just the container padding", () => {
    expect(estimateMenuHeight([])).toBe(MENU_PADDING);
  });
  it("only actionable items: one row each", () => {
    expect(estimateMenuHeight([{ label: "A" }, { label: "B", disabled: true }])).toBe(
      MENU_PADDING + 2 * MENU_ITEM_HEIGHT
    );
  });
  it("separators and headers do not count as a full row", () => {
    expect(estimateMenuHeight(items)).toBe(
      MENU_PADDING + 3 * MENU_ITEM_HEIGHT + MENU_SEP_HEIGHT + MENU_HEADER_HEIGHT
    );
    expect(estimateMenuHeight(items)).toBeLessThan(MENU_PADDING + items.length * MENU_ITEM_HEIGHT);
  });
});
