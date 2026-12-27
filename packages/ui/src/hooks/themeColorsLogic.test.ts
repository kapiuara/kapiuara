import { describe, expect, it } from "vitest";
import { tokens } from "@kapiuara/tokens";
import {
  BRAND_RESERVED_PREFIXES,
  mergeThemeColors,
  NO_THEME_COLORS,
  parseStoredThemeColors,
  reservedBrandTokens,
  resolveBrandTheme,
  sanitizeBrandTokens,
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

describe("resolveBrandTheme", () => {
  it("una marca plana vale para los dos esquemas y vuelve tal cual (misma referencia)", () => {
    const brand = { primary: "#0f766e", bg: "#f3f8f7" };
    expect(resolveBrandTheme(brand, "light")).toBe(brand);
    expect(resolveBrandTheme(brand, "dark")).toBe(brand);
  });
  it("sin marca no hay nada que resolver", () => {
    expect(resolveBrandTheme(undefined, "dark")).toBeUndefined();
  });
  it("la forma por esquema entrega la mitad del esquema que se ve", () => {
    const brand = { light: { primary: "#0f766e", bg: "#f3f8f7" }, dark: { primary: "#5eead4" } };
    expect(resolveBrandTheme(brand, "light")).toBe(brand.light);
    expect(resolveBrandTheme(brand, "dark")).toBe(brand.dark);
  });
  it("un esquema que falta no hereda la otra mitad: queda sin marca", () => {
    expect(resolveBrandTheme({ light: { primary: "#0f766e" } }, "dark")).toBeUndefined();
  });
  it("una marca plana con una clave de color llamada como un esquema no existe: `light`/`dark` deciden", () => {
    // `light`/`dark` no son claves de color, así que su sola presencia elige la forma por esquema.
    expect(resolveBrandTheme({ dark: { ink: "#fff" } }, "light")).toBeUndefined();
  });
});

describe("structural tokens are not the brand's", () => {
  const brand = {
    "--kapi-border": "#d9dee3",
    "--kapi-radius-md": "4px",
    "--kapi-shadow-card": "none",
    "--kapi-z-modal": "5",
    "--kapi-space-4": "20px",
    "--kapi-ctl-h-sm": "20px",
    "--kapi-tap": "10px",
    "--kapi-width-md": "10px"
  };

  it("keeps colour, radii and shadows, and drops the layout", () => {
    expect(sanitizeBrandTokens(brand)).toEqual({
      "--kapi-border": "#d9dee3",
      "--kapi-radius-md": "4px",
      "--kapi-shadow-card": "none"
    });
  });

  it("names the dropped ones", () => {
    expect(reservedBrandTokens(brand)).toEqual([
      "--kapi-z-modal",
      "--kapi-space-4",
      "--kapi-ctl-h-sm",
      "--kapi-tap",
      "--kapi-width-md"
    ]);
    expect(reservedBrandTokens(undefined)).toEqual([]);
  });

  it("every reserved prefix names a token that exists", () => {
    for (const prefix of BRAND_RESERVED_PREFIXES)
      expect(
        Object.keys(tokens).some((name) => name.startsWith(prefix)),
        prefix
      ).toBe(true);
  });
});
