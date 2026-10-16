import type { CapyContextMenuItem } from "./CapyContextMenu";

export type MenuButtonPlacement = { top: number; left: number; placement: "bottom" | "top" };
export type MenuNavKey = "next" | "prev" | "first" | "last";

/** Indexes of the actionable (non-separator) items, in visual order. */
export const actionableIndexes = (items: readonly CapyContextMenuItem[]): number[] =>
  items.flatMap((it, i) => (it.sep ? [] : [i]));

/**
 * Next focused index skipping separators, with wrap. `current` of -1 means nothing focused yet.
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

/**
 * Menu position (viewport coordinates), aligned to the trigger's left edge. Opens in the preferred
 * direction and flips when it does not fit and the opposite side has more room.
 */
export const placeActionMenu = (
  rect: { top: number; bottom: number; left: number },
  menuHeight: number,
  viewportHeight: number,
  gap = 6,
  prefer: "down" | "up" = "down"
): MenuButtonPlacement => {
  const below = viewportHeight - rect.bottom;
  const above = rect.top;
  const fits = (room: number) => menuHeight <= 0 || menuHeight + gap <= room;
  const up = prefer === "up" ? fits(above) || above >= below : !fits(below) && above > below;
  return up
    ? { top: Math.max(0, rect.top - gap - menuHeight), left: rect.left, placement: "top" }
    : { top: rect.bottom + gap, left: rect.left, placement: "bottom" };
};

/** Keeps the menu inside the viewport horizontally (shifts left when it would overflow the right edge). */
export const clampMenuLeft = (left: number, menuWidth: number, viewportWidth: number, margin = 8): number =>
  Math.max(margin, Math.min(left, viewportWidth - menuWidth - margin));
