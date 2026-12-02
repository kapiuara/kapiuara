import { describe, expect, it } from "vitest";
import { resolveAccent } from "./accentLogic";
import { composeBrandTheme, KAPI_INSTITUTIONS, type KapiInstitutionPreset } from "./institutionLogic";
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

  it("takes a preset of its own, so an institution that is not in the library can be used", () => {
    // Kapiuara is not UCU: it is used at UCU, UNER, SIU and the author's own projects. A name from
    // KAPI_INSTITUTIONS only reaches the ones the library happens to ship, so a preset passed by
    // the app has to compose exactly the same way.
    const uner: KapiInstitutionPreset = {
      label: "Universidad Nacional de Entre Ríos",
      accent: "teal",
      brand: {
        light: {
          bg: "#f2f6f5",
          card: "#ffffff",
          line: "#dde7e4",
          ink: "#10231f",
          font: "Inter, system-ui, sans-serif",
          fontHeading: "Inter, system-ui, sans-serif"
        },
        dark: {
          bg: "#0a1917",
          card: "#112624",
          line: "#1f3a36",
          ink: "#e7f1ef",
          font: "Inter, system-ui, sans-serif",
          fontHeading: "Inter, system-ui, sans-serif"
        },
        radii: { control: "6px", box: "4px", surface: "12px" }
      }
    };
    const s = schemes(composeBrandTheme({ institution: uner }));
    expect(s.light).toMatchObject({ bg: uner.brand.light.bg, ink: uner.brand.light.ink });
    expect(s.dark).toMatchObject({ bg: uner.brand.dark.bg, ink: uner.brand.dark.ink });
    expect(s.light?.font).toBe(uner.brand.light.font);
    expect(composeBrandTheme({ institution: uner })?.radii).toEqual(uner.brand.radii);
    // Los DOS esquemas: el acento del preset se mide contra las superficies de cada uno, así que
    // los dos primarios son distintos. Con sólo el claro, media capa queda sin fijar.
    expect(s.light?.primary).toBe(resolveAccent(uner.accent, "light", uner.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent(uner.accent, "dark", uner.brand.dark));
    expect(s.light?.primary).not.toBe(s.dark?.primary);
  });

  it("lets a brand theme win over a preset of its own, key by key", () => {
    // La capa del medio con un preset propio, no con uno de la tabla: es lo que hace el Portal UCU,
    // cuyo primario es marino en claro y ÁMBAR en oscuro. Dos tonos distintos, que `accent` no
    // puede expresar porque adapta UNO solo a los dos esquemas.
    const propio: KapiInstitutionPreset = { ...KAPI_INSTITUTIONS.ucu, label: "Portal" };
    const s = schemes(
      composeBrandTheme({
        institution: propio,
        brandTheme: { light: { primary: "#0b2545" }, dark: { primary: "#f2b705" } }
      })
    );
    expect(s.light?.primary).toBe("#0b2545");
    expect(s.dark?.primary).toBe("#f2b705");
    // Y el marco del preset propio sobrevive: la marca sólo nombró el primario.
    expect(s.light?.bg).toBe(propio.brand.light.bg);
    expect(s.dark?.ink).toBe(propio.brand.dark.ink);
  });

  it("lets a system accent win over a preset of its own", () => {
    const propio: KapiInstitutionPreset = {
      ...KAPI_INSTITUTIONS.ucu,
      label: "Proyecto propio",
      accent: "violet"
    };
    const s = schemes(composeBrandTheme({ institution: propio, accent: "amber" }));
    expect(s.light?.primary).toBe(resolveAccent("amber", "light", propio.brand.light));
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
