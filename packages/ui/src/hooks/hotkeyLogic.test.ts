import { describe, expect, it } from "vitest";
import { matchesHotkey, parseHotkey, type KeyEventLike } from "./hotkeyLogic";

const ev = (key: string, mods: Partial<KeyEventLike> = {}): KeyEventLike => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods
});

describe("parseHotkey", () => {
  it("parses mod+k", () => {
    expect(parseHotkey("mod+k")).toMatchObject({ mod: true, key: "k" });
  });
  it("is case-insensitive and supports aliases", () => {
    expect(parseHotkey("Ctrl+Shift+P")).toMatchObject({ ctrl: true, shift: true, key: "p" });
    expect(parseHotkey("esc")).toMatchObject({ key: "escape" });
  });
  it("supports a literal plus key", () => {
    expect(parseHotkey("mod++")).toMatchObject({ mod: true, key: "+" });
  });
  it("rejects unknown modifiers and empty input", () => {
    expect(parseHotkey("foo+k")).toBeNull();
    expect(parseHotkey("")).toBeNull();
  });
});

describe("matchesHotkey", () => {
  const mod = parseHotkey("mod+k")!;
  it("mod matches Ctrl or Cmd", () => {
    expect(matchesHotkey(ev("k", { ctrlKey: true }), mod)).toBe(true);
    expect(matchesHotkey(ev("K", { metaKey: true }), mod)).toBe(true);
  });
  it("rejects missing or extra modifiers", () => {
    expect(matchesHotkey(ev("k"), mod)).toBe(false);
    expect(matchesHotkey(ev("k", { ctrlKey: true, shiftKey: true }), mod)).toBe(false);
    expect(matchesHotkey(ev("k", { ctrlKey: true, altKey: true }), mod)).toBe(false);
    expect(matchesHotkey(ev("j", { ctrlKey: true }), mod)).toBe(false);
  });
  it("explicit combos require exact modifiers", () => {
    const c = parseHotkey("ctrl+shift+p")!;
    expect(matchesHotkey(ev("p", { ctrlKey: true, shiftKey: true }), c)).toBe(true);
    expect(matchesHotkey(ev("p", { metaKey: true, shiftKey: true }), c)).toBe(false);
  });
  it("plain keys need no modifiers", () => {
    expect(matchesHotkey(ev("/"), parseHotkey("/")!)).toBe(true);
    expect(matchesHotkey(ev("/", { ctrlKey: true }), parseHotkey("/")!)).toBe(false);
  });
});

describe("matchesHotkey: caracteres que en algunos teclados necesitan Shift", () => {
  it("`/` y `?` disparan con o sin Shift (en teclados es/latam `/` es Shift+7)", () => {
    const slash = parseHotkey("/")!;
    expect(matchesHotkey(ev("/", { shiftKey: true }), slash)).toBe(true);
    expect(matchesHotkey(ev("/"), slash)).toBe(true);
    expect(matchesHotkey(ev("?", { shiftKey: true }), parseHotkey("?")!)).toBe(true);
    expect(matchesHotkey(ev("/", { shiftKey: true, ctrlKey: true }), parseHotkey("mod+/")!)).toBe(true);
  });

  it("una letra sigue exigiendo el Shift exacto, y los otros modificadores no se relajan", () => {
    expect(matchesHotkey(ev("K", { shiftKey: true }), parseHotkey("k")!)).toBe(false);
    expect(matchesHotkey(ev("k", { shiftKey: true }), parseHotkey("shift+k")!)).toBe(true);
    expect(matchesHotkey(ev("/", { altKey: true }), parseHotkey("/")!)).toBe(false);
    expect(matchesHotkey(ev("Escape", { shiftKey: true }), parseHotkey("escape")!)).toBe(false);
    expect(matchesHotkey(ev(" ", { shiftKey: true }), parseHotkey("space")!)).toBe(false);
    expect(matchesHotkey(ev(" "), parseHotkey("space")!)).toBe(true);
  });
});
