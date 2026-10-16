/** Pure key-combo parsing/matching for `useHotkey`. */

export type HotkeyCombo = {
  /** Ctrl on Windows/Linux, Cmd on macOS (either one satisfies it). */
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  /** Lowercased `KeyboardEvent.key`. */
  key: string;
};

export type KeyEventLike = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
};

const ALIASES: Record<string, string> = {
  esc: "escape",
  space: " ",
  spacebar: " ",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright"
};

/** Parse "mod+k", "ctrl+shift+p", "alt+/" ... Last token is the key. Returns null when invalid. */
export const parseHotkey = (combo: string): HotkeyCombo | null => {
  const tokens = combo
    .toLowerCase()
    .split("+")
    .map((t) => t.trim());
  // A literal "+" key is written "mod++": split gives a trailing empty token.
  if (tokens.length > 1 && tokens[tokens.length - 1] === "" && tokens[tokens.length - 2] === "")
    tokens.splice(-2, 2, "+");
  const key = tokens.pop();
  if (!key) return null;
  const parsed: HotkeyCombo = {
    mod: false,
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
    key: ALIASES[key] ?? key
  };
  for (const t of tokens) {
    if (t === "mod") parsed.mod = true;
    else if (t === "ctrl" || t === "control") parsed.ctrl = true;
    else if (t === "meta" || t === "cmd" || t === "command") parsed.meta = true;
    else if (t === "alt" || t === "option") parsed.alt = true;
    else if (t === "shift") parsed.shift = true;
    else return null;
  }
  return parsed;
};

/** Whether a keyboard event satisfies the combo (modifiers must match exactly). */
export const matchesHotkey = (event: KeyEventLike, combo: HotkeyCombo): boolean => {
  if (event.key.toLowerCase() !== combo.key) return false;
  if (event.altKey !== combo.alt || event.shiftKey !== combo.shift) return false;
  if (combo.mod) {
    // mod = Ctrl or Cmd (one of them); explicit ctrl/meta in the same combo are not combined with it.
    return event.ctrlKey !== event.metaKey;
  }
  return event.ctrlKey === combo.ctrl && event.metaKey === combo.meta;
};
