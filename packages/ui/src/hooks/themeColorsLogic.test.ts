import { describe, expect, it } from "vitest";
import {
  mergeThemeColors,
  NO_THEME_COLORS,
  parseStoredThemeColors,
  sanitizeThemeColors,
  serializeThemeColors
} from "./themeColorsLogic";

describe("parseStoredThemeColors", () => {
  it("round-trips what serializeThemeColors writes", () => {
    const colors = { primary: "#ff0000", bg: "#101010" };
    expect(parseStoredThemeColors(serializeThemeColors(colors))).toEqual(colors);
  });
  it.each([null, undefined, "", "{not json", "null", "42", '"str"', "[1,2]", "{}"])(
    "treats %j as no theme",
    (raw) => {
      expect(parseStoredThemeColors(raw)).toBe(NO_THEME_COLORS);
    }
  );
  it("drops unknown keys and non-string values", () => {
    expect(sanitizeThemeColors({ primary: "#fff", nope: "#000", bg: 3, ink: "  " })).toEqual({
      primary: "#fff"
    });
  });
});

describe("serializeThemeColors", () => {
  it("writes the empty string for no theme", () => {
    expect(serializeThemeColors({})).toBe("");
  });
});

describe("mergeThemeColors", () => {
  it("lets later layers win color by color", () => {
    expect(mergeThemeColors({ primary: "#111111", bg: "#222222" }, { primary: "#333333" })).toEqual({
      primary: "#333333",
      bg: "#222222"
    });
  });
  it("does not let undefined or empty values clobber", () => {
    expect(mergeThemeColors({ primary: "#111111" }, { primary: undefined }, { primary: "" }, null)).toEqual({
      primary: "#111111"
    });
  });
});
