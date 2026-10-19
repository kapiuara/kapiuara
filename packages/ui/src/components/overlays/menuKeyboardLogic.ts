/** Keyboard model shared by every Suave menu (MenuButton, Dropdown, ContextMenu). Pure. */
export type MenuNavKey = "next" | "prev" | "first" | "last";

export type MenuKeyIntent =
  { kind: "move"; dir: MenuNavKey } | { kind: "close"; returnFocus: boolean } | { kind: "none" };

const MOVE_KEYS: Record<string, MenuNavKey> = {
  ArrowDown: "next",
  ArrowUp: "prev",
  Home: "first",
  End: "last"
};

/**
 * What a key does inside an open menu. Escape closes and returns focus to the trigger; Tab closes
 * and lets focus move on. Enter/Space are left to the native `<button>` items.
 */
export const menuKeyIntent = (key: string): MenuKeyIntent => {
  const dir = MOVE_KEYS[key];
  if (dir) return { kind: "move", dir };
  if (key === "Escape") return { kind: "close", returnFocus: true };
  if (key === "Tab") return { kind: "close", returnFocus: false };
  return { kind: "none" };
};

/**
 * Next focused index among `enabled` (indexes in visual order), with wrap. `current` of -1 means
 * nothing focused yet. Returns -1 when nothing is enabled.
 */
export const nextEnabledIndex = (current: number, dir: MenuNavKey, enabled: readonly number[]): number => {
  if (enabled.length === 0) return -1;
  if (dir === "first") return enabled[0]!;
  if (dir === "last") return enabled[enabled.length - 1]!;
  const pos = enabled.indexOf(current);
  if (dir === "next") return pos < 0 ? enabled[0]! : enabled[(pos + 1) % enabled.length]!;
  return pos < 0 ? enabled[enabled.length - 1]! : enabled[(pos - 1 + enabled.length) % enabled.length]!;
};

/** Index to focus when the menu opens: `preferred` (e.g. the selected option) if enabled, else the first. */
export const initialMenuFocus = (enabled: readonly number[], preferred?: number): number =>
  preferred !== undefined && enabled.includes(preferred) ? preferred : (enabled[0] ?? -1);

/** Reads the `data-menu-index` of the focused element (-1 when focus is outside the items). */
export const focusedMenuIndex = (el: Element | null): number => {
  const raw = el?.getAttribute("data-menu-index");
  return raw === null || raw === undefined ? -1 : Number(raw);
};
