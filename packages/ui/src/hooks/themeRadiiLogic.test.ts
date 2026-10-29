import { describe, expect, it } from "vitest";
import {
  mergeThemeRadii,
  NO_THEME_RADII,
  parseStoredThemeRadii,
  sanitizeThemeRadii,
  serializeThemeRadii
} from "./themeRadiiLogic";

describe("parseStoredThemeRadii", () => {
  it("round-trips what serializeThemeRadii writes", () => {
    const radii = { control: "999px", box: "10px", surface: "18px", squircle: "50%" };
    expect(parseStoredThemeRadii(serializeThemeRadii(radii))).toEqual(radii);
  });
  it.each([null, undefined, "", "{not json", "null", "42", '"str"', "[1,2]", "{}"])(
    "treats %j as no radii",
    (raw) => {
      expect(parseStoredThemeRadii(raw)).toBe(NO_THEME_RADII);
    }
  );
});

describe("sanitizeThemeRadii", () => {
  it("drops unknown keys and non-string values", () => {
    expect(sanitizeThemeRadii({ control: "10px", nope: "4px", surface: 18 })).toEqual({ control: "10px" });
  });
  it("drops malformed lengths in silence", () => {
    expect(sanitizeThemeRadii({ control: "10", surface: "1em", squircle: "round" })).toBe(NO_THEME_RADII);
  });
  it("control, box and surface take only px; squircle takes px or a percentage", () => {
    expect(sanitizeThemeRadii({ control: "50%", box: "50%", surface: "50%", squircle: "50%" })).toEqual({
      squircle: "50%"
    });
    expect(sanitizeThemeRadii({ squircle: "12.5px" })).toEqual({ squircle: "12.5px" });
  });
  it("keeps a valid box knob and drops an invalid one", () => {
    expect(sanitizeThemeRadii({ box: " 999px " })).toEqual({ box: "999px" });
    expect(sanitizeThemeRadii({ box: "10" })).toBe(NO_THEME_RADII);
  });
  it("trims what it keeps", () => {
    expect(sanitizeThemeRadii({ control: " 10px " })).toEqual({ control: "10px" });
  });
});

describe("serializeThemeRadii", () => {
  it("writes the empty string for no radii", () => {
    expect(serializeThemeRadii({})).toBe("");
  });
});

describe("mergeThemeRadii", () => {
  it("a later layer wins knob by knob", () => {
    expect(mergeThemeRadii({ control: "6px", surface: "10px" }, { control: "999px" })).toEqual({
      control: "999px",
      surface: "10px"
    });
  });
  it("merges the box knob like any other", () => {
    expect(mergeThemeRadii({ box: "6px" }, { control: "999px" })).toEqual({ box: "6px", control: "999px" });
  });
  it("unset values never clobber", () => {
    expect(mergeThemeRadii({ control: "6px" }, { control: undefined }, { control: "" }, null)).toEqual({
      control: "6px"
    });
  });
});
