import type { CapyContextMenuItem } from "./CapyContextMenu";

export type MenuButtonPlacement = {
  top: number;
  left: number;
  placement: "bottom" | "top";
  align?: "left" | "right";
};
export type MenuNavKey = "next" | "prev" | "first" | "last";

/** True for non-interactive entries (separators and section headers). */
export const isStaticMenuItem = (item: CapyContextMenuItem): boolean => item.sep === true || "header" in item;

/** Indexes of the actionable (not separator / header) items, in visual order. */
export const actionableIndexes = (items: readonly CapyContextMenuItem[]): number[] =>
  items.flatMap((it, i) => (isStaticMenuItem(it) ? [] : [i]));

/**
 * Next focused index skipping separators and headers and headers, with wrap. `current` of -1 means nothing focused yet.
 * Returns -1 when there is no actionable item.
 */
export const nextMenuIndex = (
  current: number,
  dir: MenuNavKey,
  items: readonly CapyContextMenuItem[]
): number => {
  const ok = actionableIndexes(items);
  if (ok.length === 0) return -1;
  if (dir === "first") return ok[0]!;
  if (dir === "last") return ok[ok.length - 1]!;
  const pos = ok.indexOf(current);
  if (dir === "next") return pos < 0 ? ok[0]! : ok[(pos + 1) % ok.length]!;
  return pos < 0 ? ok[ok.length - 1]! : ok[(pos - 1 + ok.length) % ok.length]!;
};

export type MenuAlign = "left" | "right";

/**
 * Menu position (viewport coordinates). Horizontally the menu is anchored to the trigger edge that
 * has room: left-aligned by default, right-aligned when left-align would overflow the viewport or the
 * trigger sits in the right half. Vertically it opens in the preferred direction and flips when it
 * does not fit and the opposite side has more room.
 */
export const placeActionMenu = (
  rect: { top: number; bottom: number; left: number; right: number },
  menu: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 6,
  prefer: "down" | "up" = "down",
  margin = 8
): MenuButtonPlacement => {
  const below = viewport.height - rect.bottom;
  const above = rect.top;
  const fits = (room: number) => menu.height <= 0 || menu.height + gap <= room;
  const up = prefer === "up" ? fits(above) || above >= below : !fits(below) && above > below;

  const overflowsRight = menu.width > 0 && rect.left + menu.width > viewport.width - margin;
  const inRightHalf = (rect.left + rect.right) / 2 > viewport.width / 2;
  const overflowsLeftWhenRight = menu.width > 0 && rect.right - menu.width < margin;
  const align: MenuAlign = (overflowsRight || inRightHalf) && !overflowsLeftWhenRight ? "right" : "left";
  const left = align === "right" ? rect.right - menu.width : rect.left;

  return up
    ? { top: Math.max(0, rect.top - gap - menu.height), left, placement: "top", align }
    : { top: rect.bottom + gap, left, placement: "bottom", align };
};

/** Last-resort safety net: keeps the menu inside the viewport horizontally. */
export const clampMenuLeft = (left: number, menuWidth: number, viewportWidth: number, margin = 8): number =>
  Math.max(margin, Math.min(left, viewportWidth - menuWidth - margin));
