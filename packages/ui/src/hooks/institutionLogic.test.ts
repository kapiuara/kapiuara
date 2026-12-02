import { describe, expect, it } from "vitest";
import { resolveAccent } from "./accentLogic";
import { composeBrandTheme, KAPI_INSTITUTIONS } from "./institutionLogic";
import type { KapiBrandTheme, KapiBrandThemeSchemes } from "./themeColorsLogic";

const schemes = (brand: KapiBrandTheme | undefined): KapiBrandThemeSchemes => brand as KapiBrandThemeSchemes;

describe("composeBrandTheme", () => {
  it("returns the brand theme untouched when there is no institution and no accent", () => {
    const brand: KapiBrandTheme = { primary: "#123456" };
    expect(composeBrandTheme({ brandTheme: brand })).toBe(brand);
    expect(composeBrandTheme({})).toBeUndefined();
  });

  it("turns an accent into a per-scheme primary that reads in each scheme", () => {
    const out = schemes(composeBrandTheme({ accent: "teal" }));
    expect(out.light?.primary).toBe(resolveAccent("teal", "light"));
    expect(out.dark?.primary).toBe(resolveAccent("teal", "dark"));
  });

  it("applies the institution: neutrals, fonts and radii for both schemes, plus its default accent", () => {
    const ucu = KAPI_INSTITUTIONS.ucu;
    const out = composeBrandTheme({ institution: "ucu" });
    const s = schemes(out);
    expect(s.light).toMatchObject({
      bg: ucu.brand.light.bg,
      card: ucu.brand.light.card,
      ink: ucu.brand.light.ink
    });
    expect(s.dark).toMatchObject({
      bg: ucu.brand.dark.bg,
      card: ucu.brand.dark.card,
      ink: ucu.brand.dark.ink
    });
    expect(s.light?.font).toBe(ucu.brand.light.font);
    expect(s.light?.fontHeading).toBe(ucu.brand.light.fontHeading);
    expect(out?.radii).toEqual(ucu.brand.radii);
    expect(s.light?.primary).toBe(resolveAccent(ucu.accent, "light", ucu.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent(ucu.accent, "dark", ucu.brand.dark));
  });

  it("lets the system accent replace the institution's default, measured on the institution's surfaces", () => {
    const ucu = KAPI_INSTITUTIONS.ucu;
    const s = schemes(composeBrandTheme({ institution: "ucu", accent: "orange" }));
    expect(s.light?.primary).toBe(resolveAccent("orange", "light", ucu.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent("orange", "dark", ucu.brand.dark));
    // Same marco, same neutrals: only the accent changes from one system to the next.
    expect(s.light?.bg).toBe(ucu.brand.light.bg);
  });

  it("stacks institution < brandTheme < accent, key by key", () => {
    const s = schemes(
      composeBrandTheme({
        institution: "ucu",
        brandTheme: { light: { ink: "#000000", primary: "#ff0000", tokens: { "--kapi-border": "#ccc" } } },
        accent: "green"
      })
    );
    expect(s.light?.ink).toBe("#000000");
    expect(s.light?.tokens).toEqual({ "--kapi-border": "#ccc" });
    expect(s.light?.primary).toBe(resolveAccent("green", "light", KAPI_INSTITUTIONS.ucu.brand.light));
    // A scheme the brand left out keeps the institution's values.
    expect(s.dark?.ink).toBe(KAPI_INSTITUTIONS.ucu.brand.dark.ink);
  });

  it("reads a flat brand theme as the same colours for both schemes, and keeps its radii", () => {
    const out = composeBrandTheme({
      brandTheme: { ink: "#111111", radii: { control: "4px" } },
      accent: "red"
    });
    expect(schemes(out).light?.ink).toBe("#111111");
    expect(schemes(out).dark?.ink).toBe("#111111");
    expect(out?.radii).toEqual({ control: "4px" });
  });

  it("keeps the brand's own primary when the accent is not a colour it can read", () => {
    const s = schemes(composeBrandTheme({ brandTheme: { primary: "#336699" }, accent: "tomato" }));
    expect(s.light?.primary).toBe("#336699");
    expect(s.dark?.primary).toBe("#336699");
  });
});
