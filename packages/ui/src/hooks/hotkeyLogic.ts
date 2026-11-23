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

/**
 * The tokens of a combo. A literal "+" key is written "mod++", so the split leaves two empty
 * trailing tokens that must be folded back into one "+".
 *
 * This is the ONLY place that knows that rule. When two places knew it, they disagreed: the parser
 * folded the empties and the shortcuts help dropped them, so a Ctrl + "+" binding was drawn as just
 * "Ctrl" and the help named the wrong key.
 */
export const hotkeyTokens = (combo: string): string[] => {
  const tokens = combo.split("+").map((t) => t.trim());
  if (tokens.length > 1 && tokens[tokens.length - 1] === "" && tokens[tokens.length - 2] === "")
    tokens.splice(-2, 2, "+");
  return tokens;
};

/** Parse "mod+k", "ctrl+shift+p", "alt+/" ... Last token is the key. Returns null when invalid. */
export const parseHotkey = (combo: string): HotkeyCombo | null => {
  const tokens = hotkeyTokens(combo.toLowerCase());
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

/**
 * A single visible character with no upper/lower case (`/`, `?`, `1`): the character already encodes
 * Shift. Space is excluded: Shift+Space types the same character and is a different shortcut.
 */
const isCaselessChar = (key: string): boolean =>
  key.length === 1 && key !== " " && key.toLowerCase() === key.toUpperCase();

/**
 * Whether a keyboard event satisfies the combo (modifiers must match exactly). Shift is not compared
 * for a caseless character the combo does not pair with `shift`: which keys need Shift to type `/` or
 * `?` depends on the layout (`/` is Shift+7 on es/latam keyboards).
 */
export const matchesHotkey = (event: KeyEventLike, combo: HotkeyCombo): boolean => {
  if (event.key.toLowerCase() !== combo.key) return false;
  if (event.altKey !== combo.alt) return false;
  const shiftFree = !combo.shift && isCaselessChar(combo.key);
  if (!shiftFree && event.shiftKey !== combo.shift) return false;
  if (combo.mod) {
    // mod = Ctrl or Cmd (one of them); explicit ctrl/meta in the same combo are not combined with it.
    return event.ctrlKey !== event.metaKey;
  }
  return event.ctrlKey === combo.ctrl && event.metaKey === combo.meta;
};
