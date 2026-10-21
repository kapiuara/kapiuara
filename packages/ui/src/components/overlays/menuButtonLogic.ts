import type { CapyMenuItem } from "./CapyContextMenu";
import { nextEnabledIndex, type MenuNavKey } from "./menuKeyboardLogic";
import { placePopover, shiftIntoView } from "./popoverLogic";

export type { MenuNavKey } from "./menuKeyboardLogic";

export type MenuButtonPlacement = {
  top: number;
  left: number;
  placement: "bottom" | "top";
  align?: "left" | "right";
};

/** True for non-interactive entries (separators and section headers). */
export const isStaticMenuItem = (item: CapyMenuItem): boolean => item.sep === true || "header" in item;

/** True for entries keyboard navigation skips: separators, headers and disabled items. */
const isSkippedMenuItem = (item: CapyMenuItem): boolean =>
  isStaticMenuItem(item) || ("label" in item && item.disabled === true);

/** Indexes of the actionable (not separator / header / disabled) items, in visual order. */
export const actionableIndexes = (items: readonly CapyMenuItem[]): number[] =>
  items.flatMap((it, i) => (isSkippedMenuItem(it) ? [] : [i]));

/**
 * Next focused index skipping separators, headers and disabled items, with wrap. `current` of -1 means nothing focused yet.
 * Returns -1 when there is no actionable item.
 */
export const nextMenuIndex = (current: number, dir: MenuNavKey, items: readonly CapyMenuItem[]): number =>
  nextEnabledIndex(current, dir, actionableIndexes(items));

export type MenuAlign = "left" | "right";

/** Engine options the component uses: auto edge align, flip, and the horizontal clamp (`clampMenuLeft`). */
export const ACTION_MENU_PLACEMENT = { align: "auto", flip: "auto", shift: true } as const;

/**
 * Menu position (viewport coordinates). Horizontally the menu is anchored to the trigger edge that
 * has room: left-aligned by default, right-aligned when left-align would overflow the viewport or the
 * trigger sits in the right half. Vertically it opens in the preferred direction and flips when it
 * does not fit and the opposite side has more room. Thin wrapper over `placePopover` (`align: "auto"`).
 */
export const placeActionMenu = (
  rect: { top: number; bottom: number; left: number; right: number },
  menu: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 6,
  prefer: "down" | "up" = "down",
  margin = 8
): MenuButtonPlacement => {
  const anchor = { ...rect, width: rect.right - rect.left, height: rect.bottom - rect.top };
  const p = placePopover(anchor, menu, viewport, {
    side: prefer === "up" ? "top" : "bottom",
    align: "auto",
    offset: gap,
    margin,
    shift: false
  });
  return {
    top: p.top,
    left: p.left,
    placement: p.side === "top" ? "top" : "bottom",
    align: p.align === "end" ? "right" : "left"
  };
};

/** Last-resort safety net: keeps the menu inside the viewport horizontally. */
export const clampMenuLeft = (left: number, menuWidth: number, viewportWidth: number, margin = 8): number =>
  shiftIntoView(left, menuWidth, viewportWidth, margin);
