import { describe, expect, it } from "vitest";
import { KAPI_ACCENTS, resolveAccent } from "./accentLogic";
import { EXAMPLE_INSTITUTE, EXAMPLE_UNIVERSITY } from "../test/institutions";
import { composeBrandTheme, type KapiInstitutionPreset } from "./institutionLogic";
import { tintedNeutrals } from "./neutralTintLogic";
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
    for (const scheme of ["light", "dark"] as const) {
      const t = tintedNeutrals(KAPI_ACCENTS.teal, scheme);
      expect(out[scheme]?.primary).toBe(
        resolveAccent("teal", scheme, { bg: t?.bg ?? "", card: t?.card ?? "" })
      );
    }
  });

  it("applies the institution: neutrals, fonts and radii for both schemes, plus its default accent", () => {
    const uni = EXAMPLE_UNIVERSITY;
    const out = composeBrandTheme({ institution: EXAMPLE_UNIVERSITY });
    const s = schemes(out);
    expect(s.light).toMatchObject({
      bg: uni.brand.light.bg,
      card: uni.brand.light.card,
      ink: uni.brand.light.ink
    });
    expect(s.dark).toMatchObject({
      bg: uni.brand.dark?.bg,
      card: uni.brand.dark?.card,
      ink: uni.brand.dark?.ink
    });
    expect(s.light?.font).toBe(uni.brand.light.font);
    expect(s.light?.fontHeading).toBe(uni.brand.light.fontHeading);
    expect(out?.radii).toEqual(uni.brand.radii);
    expect(s.light?.primary).toBe(resolveAccent(uni.accent, "light", uni.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent(uni.accent, "dark", uni.brand.dark));
  });

  it("without a dark scheme of its own, dark keeps kapiuara's neutrals and takes only the fonts", () => {
    const { dark: _dark, ...brand } = EXAMPLE_UNIVERSITY.brand;
    const preset: KapiInstitutionPreset = { ...EXAMPLE_UNIVERSITY, brand };
    const out = composeBrandTheme({ institution: preset }) as KapiBrandThemeSchemes;
    expect(out.dark?.bg).toBeUndefined();
    expect(out.dark?.card).toBeUndefined();
    expect(out.dark?.ink).toBeUndefined();
    expect(out.dark?.font).toBe(brand.light.font);
    expect(out.dark?.fontHeading).toBe(brand.light.fontHeading);
    expect(out.dark?.primary).toBe(resolveAccent(preset.accent, "dark", { bg: "#1e1c29", card: "#292636" }));
    expect(out.light?.bg).toBe(brand.light.bg);
  });

  it("takes the preset the app writes", () => {
    // The library ships no institution: the app writes its preset and passes the object.
    const inst = EXAMPLE_INSTITUTE;
    const s = schemes(composeBrandTheme({ institution: inst }));
    expect(s.light).toMatchObject({ bg: inst.brand.light.bg, ink: inst.brand.light.ink });
    expect(s.dark).toMatchObject({ bg: inst.brand.dark?.bg, ink: inst.brand.dark?.ink });
    expect(s.light?.font).toBe(inst.brand.light.font);
    expect(composeBrandTheme({ institution: inst })?.radii).toEqual(inst.brand.radii);
    // Los DOS esquemas: el acento del preset se mide contra las superficies de cada uno, así que
    // los dos primarios son distintos. Con sólo el claro, media capa queda sin fijar.
    expect(s.light?.primary).toBe(resolveAccent(inst.accent, "light", inst.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent(inst.accent, "dark", inst.brand.dark));
    expect(s.light?.primary).not.toBe(s.dark?.primary);
  });

  it("lets a brand theme win over a preset of its own, key by key", () => {
    // La capa del medio con un preset propio: un consumidor real tiene el primario marino en claro y
    // ÁMBAR en oscuro. Dos tonos distintos, que `accent` no
    // puede expresar porque adapta UNO solo a los dos esquemas.
    const propio: KapiInstitutionPreset = { ...EXAMPLE_UNIVERSITY, label: "Portal" };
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
    expect(s.dark?.ink).toBe(propio.brand.dark?.ink);
  });

  it("lets a system accent win over a preset of its own", () => {
    const propio = {
      ...EXAMPLE_UNIVERSITY,
      label: "Proyecto propio",
      accent: "violet"
    } satisfies KapiInstitutionPreset;
    const s = schemes(composeBrandTheme({ institution: propio, accent: "amber" }));
    expect(s.light?.primary).toBe(resolveAccent("amber", "light", propio.brand.light));
  });

  it("lets the system accent replace the institution's default, measured on the institution's surfaces", () => {
    const uni = EXAMPLE_UNIVERSITY;
    const s = schemes(composeBrandTheme({ institution: EXAMPLE_UNIVERSITY, accent: "orange" }));
    expect(s.light?.primary).toBe(resolveAccent("orange", "light", uni.brand.light));
    expect(s.dark?.primary).toBe(resolveAccent("orange", "dark", uni.brand.dark));
    // Same marco, same neutrals: only the accent changes from one system to the next.
    expect(s.light?.bg).toBe(uni.brand.light.bg);
  });

  it("stacks institution < brandTheme < accent, key by key", () => {
    const s = schemes(
      composeBrandTheme({
        institution: EXAMPLE_UNIVERSITY,
        brandTheme: { light: { ink: "#000000", primary: "#ff0000", tokens: { "--kapi-border": "#ccc" } } },
        accent: "green"
      })
    );
    expect(s.light?.ink).toBe("#000000");
    expect(s.light?.tokens).toEqual({ "--kapi-border": "#ccc" });
    expect(s.light?.primary).toBe(resolveAccent("green", "light", EXAMPLE_UNIVERSITY.brand.light));
    // A scheme the brand left out keeps the institution's values.
    expect(s.dark?.ink).toBe(EXAMPLE_UNIVERSITY.brand.dark?.ink);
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

  it("resolves a per-scheme accent with each scheme's own colour, still adjusted to AA", () => {
    const s = schemes(composeBrandTheme({ accent: { light: "#0b2545", dark: "#f2b705" } }));
    expect(s.light?.primary).toBe(resolveAccent("#0b2545", "light"));
    expect(s.dark?.primary).toBe(resolveAccent("#f2b705", "dark"));
    expect(s.light?.primary).toBe("#0b2545");
    expect(s.dark?.primary).toBe("#f2b705");
    // A plain string keeps today's behaviour: the same seed, adjusted in each scheme.
    const one = schemes(composeBrandTheme({ accent: "#f2b705" }));
    expect(one.light?.primary).toBe(resolveAccent("#f2b705", "light"));
    expect(one.dark?.primary).toBe(resolveAccent("#f2b705", "dark"));
  });

  it("gives the mark its own colour, as written, and leaves it out when only the action is set", () => {
    const s = schemes(
      composeBrandTheme({ accent: { action: { light: "#0b2545", dark: "#f2b705" }, mark: "#F2B705" } })
    );
    expect(s.light?.primary).toBe("#0b2545");
    expect(s.dark?.primary).toBe("#f2b705");
    // Not darkened toward AA: the mark is decoration.
    expect(s.light?.mark).toBe("#f2b705");
    expect(s.dark?.mark).toBe("#f2b705");
    expect(schemes(composeBrandTheme({ accent: "#f2b705" })).light).not.toHaveProperty("mark");
    // A mark alone keeps the institution's accent as the action colour.
    const only = schemes(composeBrandTheme({ institution: EXAMPLE_UNIVERSITY, accent: { mark: "teal" } }));
    expect(only.light?.primary).toBe(
      resolveAccent(EXAMPLE_UNIVERSITY.accent, "light", EXAMPLE_UNIVERSITY.brand.light)
    );
    expect(only.light?.mark).toBe(KAPI_ACCENTS.teal);
  });
});

describe("composeBrandTheme: neutrals tinted by the accent", () => {
  it("fills the four neutrals of each scheme with the accent's tint when nobody set them", () => {
    const s = schemes(composeBrandTheme({ accent: "orange" }));
    expect(s.light).toMatchObject(tintedNeutrals(KAPI_ACCENTS.orange, "light") ?? {});
    expect(s.dark).toMatchObject(tintedNeutrals(KAPI_ACCENTS.orange, "dark") ?? {});
  });

  it("tints each scheme with that scheme's own action colour", () => {
    const s = schemes(composeBrandTheme({ accent: { light: "#0b2545", dark: "#f2b705" } }));
    expect(s.light?.bg).toBe(tintedNeutrals("#0b2545", "light")?.bg);
    expect(s.dark?.bg).toBe(tintedNeutrals("#f2b705", "dark")?.bg);
  });

  it("resolves the accent against the tinted page and card", () => {
    const s = schemes(composeBrandTheme({ accent: "amber" }));
    const light = tintedNeutrals(KAPI_ACCENTS.amber, "light");
    expect(s.light?.primary).toBe(
      resolveAccent("amber", "light", { bg: light?.bg ?? "", card: light?.card ?? "" })
    );
  });

  it("lets the app's brand theme win, key by key", () => {
    const s = schemes(
      composeBrandTheme({
        accent: "orange",
        brandTheme: { light: { bg: "#fafafa" }, dark: { ink: "#eeeeee" } }
      })
    );
    expect(s.light?.bg).toBe("#fafafa");
    expect(s.light?.line).toBe(tintedNeutrals(KAPI_ACCENTS.orange, "light")?.line);
    expect(s.dark?.ink).toBe("#eeeeee");
    expect(s.dark?.bg).toBe(tintedNeutrals(KAPI_ACCENTS.orange, "dark")?.bg);
  });

  it("lets the institution's neutrals win", () => {
    const s = schemes(composeBrandTheme({ institution: EXAMPLE_UNIVERSITY, accent: "orange" }));
    expect(s.light?.bg).toBe(EXAMPLE_UNIVERSITY.brand.light.bg);
    expect(s.dark?.bg).toBe(EXAMPLE_UNIVERSITY.brand.dark?.bg);
  });

  it("does not tint with the institution's default accent, only with the system's own", () => {
    // A preset without `dark` leaves that scheme to kapiuara: its default accent does not tint it.
    const lightOnly: KapiInstitutionPreset = {
      ...EXAMPLE_INSTITUTE,
      brand: { light: EXAMPLE_INSTITUTE.brand.light, radii: EXAMPLE_INSTITUTE.brand.radii }
    };
    const s = schemes(composeBrandTheme({ institution: lightOnly }));
    expect(s.dark?.bg).toBeUndefined();
    // With the system's own accent, the dark scheme nobody pinned is tinted.
    const own = schemes(composeBrandTheme({ institution: lightOnly, accent: "teal" }));
    expect(own.dark?.bg).toBe(tintedNeutrals(KAPI_ACCENTS.teal, "dark")?.bg);
  });

  it("keeps the brand theme's pinned tokens, which win over every derived colour", () => {
    const s = schemes(
      composeBrandTheme({ accent: "teal", brandTheme: { tokens: { "--kapi-bg": "#000000" } } })
    );
    expect(s.light?.tokens).toEqual({ "--kapi-bg": "#000000" });
  });
});

describe("composeBrandTheme: an institution that fixes only type and shape", () => {
  const typeOnly: KapiInstitutionPreset = {
    label: "Solo tipografía",
    accent: "slate",
    brand: {
      light: { font: "Serif A", fontHeading: "Serif B" },
      dark: { font: "Serif A", fontHeading: "Serif B" },
      radii: { control: "6px", box: "4px", surface: "12px" }
    }
  };

  it("keeps its fonts and radii and lets each system's accent tint the neutrals", () => {
    const out = composeBrandTheme({ institution: typeOnly, accent: "orange" });
    const s = schemes(out);
    for (const scheme of ["light", "dark"] as const) {
      expect(s[scheme]).toMatchObject({ font: "Serif A", fontHeading: "Serif B" });
      expect(s[scheme]).toMatchObject(tintedNeutrals(KAPI_ACCENTS.orange, scheme) ?? {});
    }
    expect(out?.radii).toEqual(typeOnly.brand.radii);
  });

  it("two systems of the same institution get different pages", () => {
    const a = schemes(composeBrandTheme({ institution: typeOnly, accent: "orange" }));
    const b = schemes(composeBrandTheme({ institution: typeOnly, accent: "blue" }));
    expect(a.light?.bg).not.toBe(b.light?.bg);
    expect(a.light?.font).toBe(b.light?.font);
  });
});
