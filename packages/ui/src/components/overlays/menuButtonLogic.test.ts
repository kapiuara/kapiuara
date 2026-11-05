import { describe, expect, it } from "vitest";
import type { KapiMenuItem } from "./KapiContextMenu";
import {
  actionableIndexes,
  estimateMenuHeight,
  MENU_HEADER_HEIGHT,
  MENU_ITEM_HEIGHT,
  MENU_PADDING,
  MENU_SEP_HEIGHT,
  nextMenuIndex
} from "./menuButtonLogic";

const items: KapiMenuItem[] = [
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
    const withDisabled: KapiMenuItem[] = [{ label: "A" }, { label: "B", disabled: true }, { label: "C" }];
    expect(actionableIndexes(withDisabled)).toEqual([0, 2]);
    expect(nextMenuIndex(0, "next", withDisabled)).toBe(2);
    expect(nextMenuIndex(2, "prev", withDisabled)).toBe(0);
    expect(nextMenuIndex(-1, "next", [{ label: "X", disabled: true }])).toBe(-1);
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
