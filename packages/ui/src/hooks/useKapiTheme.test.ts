import { beforeEach, describe, expect, it } from "vitest";
import {
  FONTS,
  isFontKey,
  isTheme,
  isThemePreference,
  readStored,
  readThemePreference,
  themeStorageKeys,
  resolveTheme,
  themeRootStyle,
  toggledPreference
} from "./useKapiTheme";

describe("readStored", () => {
  beforeEach(() => localStorage.clear());
  it("devuelve el fallback si no hay valor", () => {
    expect(readStored("kapi:theme", "light")).toBe("light");
  });
  it("devuelve el valor guardado", () => {
    localStorage.setItem("kapi:theme", "dark");
    expect(readStored("kapi:theme", "light")).toBe("dark");
  });
});

describe("validadores", () => {
  it("isTheme / isFontKey rechazan valores desconocidos", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("sepia")).toBe(false);
    expect(isFontKey("roboto")).toBe(true);
    expect(isFontKey("roboto")).toBe(true);
    expect(isFontKey("system")).toBe(true);
    expect(isFontKey("comic")).toBe(false);
  });
});

describe("themeRootStyle", () => {
  it("sin tema ni acento emite sólo la fuente (no aparecen tokens nuevos)", () => {
    expect(themeRootStyle({ font: "roboto", accent: "" })).toEqual({ "--kapi-font": FONTS.roboto });
  });
  it("resuelve la familia de Roboto", () => {
    expect(themeRootStyle({ font: "roboto", accent: "" })).toEqual({ "--kapi-font": FONTS.roboto });
    expect(FONTS.roboto).toContain("Roboto");
  });
  it("con sólo acento emite --kapi-primary y --kapi-primary-fg, y nada más", () => {
    const style = themeRootStyle({ font: "system", accent: "#ff0000" }) as Record<string, string>;
    expect(Object.keys(style).sort()).toEqual(["--kapi-font", "--kapi-primary", "--kapi-primary-fg"]);
    expect(style["--kapi-primary"]).toBe("#ff0000");
  });
  it("un acento claro recibe texto oscuro (antes quedaba #fff)", () => {
    const style = themeRootStyle({ font: "roboto", accent: "#ffeb3b" }) as Record<string, string>;
    expect(style["--kapi-primary-fg"]).not.toBe("#ffffff");
  });
  it("el tema de marca es la base y lo del usuario gana color por color", () => {
    const style = themeRootStyle(
      { font: "roboto", accent: "", customTheme: { primary: "#00ff00" } },
      { primary: "#ff0000", danger: "#aa0000" }
    ) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("#00ff00");
    expect(style["--kapi-danger"]).toBe("#aa0000");
  });
  it("el tema propio gana sobre el acento", () => {
    const style = themeRootStyle({
      font: "roboto",
      accent: "#ff0000",
      customTheme: { primary: "#0000ff" }
    }) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("#0000ff");
  });
  it("con una marca, --kapi-primary sale INLINE: ninguna regla `.kapi[data-theme=dark]` del consumidor lo pisa", () => {
    // El hecho que el README contó al revés. Un custom property inline gana a cualquier selector, así
    // que redefinir `--kapi-primary` en CSS no afina el oscuro cuando hay `brandTheme`.
    for (const theme of ["light", "dark"] as const) {
      const style = themeRootStyle({ font: "roboto", accent: "", theme }, { primary: "#0f766e" }) as Record<
        string,
        string
      >;
      expect(style["--kapi-primary"], theme).toBe("#0f766e");
    }
  });
  it("una marca por esquema aplica sólo la mitad del esquema que se ve", () => {
    const brand = {
      light: { primary: "#0f766e", bg: "#f3f8f7" },
      dark: { primary: "#5eead4", bg: "#0b1f1c" }
    };
    const at = (theme: "light" | "dark") =>
      themeRootStyle({ font: "roboto", accent: "", theme }, brand) as Record<string, string>;
    expect(at("light")["--kapi-primary"]).toBe("#0f766e");
    expect(at("light")["--kapi-bg"]).toBe("#f3f8f7");
    expect(at("dark")["--kapi-primary"]).toBe("#5eead4");
    expect(at("dark")["--kapi-bg"]).toBe("#0b1f1c");
  });
  it("una marca por esquema sin la mitad oscura no tiñe el oscuro, y el acento sigue ganando", () => {
    const style = themeRootStyle(
      { font: "roboto", accent: "#ff0000", theme: "dark" },
      { light: { primary: "#0f766e", bg: "#f3f8f7" } }
    ) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("#ff0000");
    expect(style).not.toHaveProperty("--kapi-bg");
  });
  it("una marca plana sigue valiendo para los dos esquemas, igual que antes", () => {
    const brand = { primary: "#0f766e", bg: "#f3f8f7" };
    const at = (theme: "light" | "dark") =>
      themeRootStyle({ font: "roboto", accent: "", theme }, brand) as Record<string, string>;
    expect(at("dark")["--kapi-bg"]).toBe("#f3f8f7");
    expect(at("light")["--kapi-bg"]).toBe("#f3f8f7");
  });
  it("los radios del estado salen como custom properties, y sin radios no sale ninguna", () => {
    const none = themeRootStyle({ font: "roboto", accent: "" }) as Record<string, string>;
    expect(Object.keys(none).filter((k) => k.startsWith("--kapi-radius"))).toEqual([]);
    const style = themeRootStyle({
      font: "roboto",
      accent: "",
      radii: { control: "999px", squircle: "50%" }
    }) as Record<string, string>;
    expect(style["--kapi-radius-md"]).toBe("999px");
    expect(style["--kapi-radius-squircle"]).toBe("50%");
    expect(style).not.toHaveProperty("--kapi-radius-xl");
  });
  it("alternar claro/oscuro con el mismo tema cambia lo derivado", () => {
    const base = { font: "roboto", accent: "", customTheme: { ink: "#222222" } } as const;
    const light = themeRootStyle({ ...base, theme: "light" }) as Record<string, string>;
    const dark = themeRootStyle({ ...base, theme: "dark" }) as Record<string, string>;
    expect(light["--kapi-ink-2"]).not.toBe(dark["--kapi-ink-2"]);
    expect(light["--kapi-ink"]).toBe(dark["--kapi-ink"]);
  });
  it("fuente: default < marca < elección de la persona < tema propio", () => {
    const font = (state: object, brand?: object) =>
      (themeRootStyle({ font: "roboto", accent: "", ...state }, brand) as Record<string, string>)[
        "--kapi-font"
      ];
    expect(font({})).toBe(FONTS.roboto);
    expect(font({ fontChosen: false }, { font: "Georgia, serif" })).toBe("Georgia, serif");
    expect(font({ fontChosen: true }, { font: "Georgia, serif" })).toBe(FONTS.roboto);
    expect(font({ fontChosen: true, customTheme: { font: "Courier" } }, { font: "Georgia" })).toBe("Courier");
  });
  it("un acento que parseColor no entiende se emite igual, sin --kapi-primary-fg", () => {
    const style = themeRootStyle({ font: "roboto", accent: "red" }) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("red");
    expect(style).not.toHaveProperty("--kapi-primary-fg");
  });
  it("un acento no parseable pisa el primario de la marca y no hereda su -fg", () => {
    const style = themeRootStyle({ font: "roboto", accent: "red" }, { primary: "#0f766e" }) as Record<
      string,
      string
    >;
    expect(style["--kapi-primary"]).toBe("red");
    expect(style).not.toHaveProperty("--kapi-primary-fg");
  });
  it.each([
    ["customTheme", { customTheme: { primary: "red" } }, undefined],
    ["brandTheme", {}, { primary: "red" }]
  ])("un primary no parseable por %s se emite igual, sin -fg", (_name, state, brand) => {
    const style = themeRootStyle({ font: "roboto", accent: "", ...state }, brand) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("red");
    expect(style).not.toHaveProperty("--kapi-primary-fg");
  });
  it("el primario del tema propio gana sobre un acento no parseable", () => {
    const style = themeRootStyle({
      font: "roboto",
      accent: "red",
      customTheme: { primary: "#0000ff" }
    }) as Record<string, string>;
    expect(style["--kapi-primary"]).toBe("#0000ff");
  });
});

describe("tema sistema", () => {
  it("isThemePreference acepta light, dark y system", () => {
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
  });
  it("resolveTheme: system sigue al SO; light/dark lo ignoran", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("readThemePreference: guardado válido, si no `system` (sin elección manda el SO)", () => {
    localStorage.clear();
    expect(readThemePreference()).toBe("system");
    localStorage.setItem("kapi:theme", "light");
    expect(readThemePreference()).toBe("light");
    localStorage.setItem("kapi:theme", "sepia");
    expect(readThemePreference()).toBe("system");
  });
  it("toggledPreference: alterna sobre lo que se ve y queda explícito", () => {
    expect(toggledPreference("dark")).toBe("light");
    expect(toggledPreference("light")).toBe("dark");
  });
});

describe("claves con namespace", () => {
  beforeEach(() => localStorage.clear());
  it("themeStorageKeys: default kapi:* y namespace propio", () => {
    expect(themeStorageKeys()).toEqual({
      theme: "kapi:theme",
      accent: "kapi:accent",
      font: "kapi:font",
      motion: "kapi:motion",
      customTheme: "kapi:customTheme",
      radii: "kapi:radii"
    });
    expect(themeStorageKeys("tramites").theme).toBe("tramites:theme");
  });
  it("readThemePreference migra v2_theme en la primera lectura", () => {
    localStorage.setItem("v2_theme", "dark");
    expect(readThemePreference()).toBe("dark");
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
  it("readThemePreference con namespace lee su propia clave", () => {
    localStorage.setItem("kapi:theme", "dark");
    localStorage.setItem("tramites:theme", "system");
    expect(readThemePreference("tramites")).toBe("system");
    expect(readThemePreference()).toBe("dark");
  });
});

describe("brandTheme.radii: la marca declara su forma", () => {
  it("emite los tokens de radio de la marca", () => {
    const style = themeRootStyle(
      { font: "roboto", accent: "" },
      { primary: "#0B2545", radii: { control: "999px", surface: "22px" } }
    ) as Record<string, string>;
    // La identidad de un portal real: controles en píldora y tarjetas de 22px.
    // `control` es el ANCLA de su escala, no un token suelto: emite `--kapi-radius-md` con el
    // valor dado y deriva el resto del escalón (`ctl-sm` sale 899.1px, que sigue siendo píldora).
    expect(style["--kapi-radius-md"]).toBe("999px");
    expect(style["--kapi-radius-surface"]).toBe("22px");
  });

  it("vale igual en los dos esquemas: la forma no cambia con el tema", () => {
    const marca = { light: { primary: "#0B2545" }, dark: { primary: "#F2B705" }, radii: { surface: "22px" } };
    const claro = themeRootStyle({ font: "roboto", accent: "", theme: "light" as const }, marca) as Record<
      string,
      string
    >;
    const oscuro = themeRootStyle({ font: "roboto", accent: "", theme: "dark" as const }, marca) as Record<
      string,
      string
    >;
    expect(claro["--kapi-radius-surface"]).toBe("22px");
    expect(oscuro["--kapi-radius-surface"]).toBe("22px");
    // Y el color sí cambia: es lo que prueba que los dos esquemas se resolvieron de verdad.
    expect(claro["--kapi-primary"]).not.toBe(oscuro["--kapi-primary"]);
  });

  it("la preferencia de la persona le GANA a la marca", () => {
    // `setRadii` es el casillero de quien usa la app, no el de la marca: si alguien eligió esquinas
    // rectas, la marca no se las vuelve a redondear.
    const style = themeRootStyle(
      { font: "roboto", accent: "", radii: { surface: "0px" } },
      { radii: { surface: "22px" } }
    ) as Record<string, string>;
    expect(style["--kapi-radius-surface"]).toBe("0px");
  });

  it("sin radios en la marca no aparece ningún token de radio", () => {
    const style = themeRootStyle({ font: "roboto", accent: "" }, { primary: "#0B2545" }) as Record<
      string,
      string
    >;
    expect(Object.keys(style).some((k) => k.startsWith("--kapi-radius"))).toBe(false);
  });
});

describe("brandTheme.fontHeading: una segunda familia para los titulares", () => {
  it("emite --kapi-font-heading", () => {
    const style = themeRootStyle(
      { font: "roboto", accent: "" },
      { font: "'Public Sans', sans-serif", fontHeading: "'Bricolage Grotesque', sans-serif" }
    ) as Record<string, string>;
    expect(style["--kapi-font"]).toBe("'Public Sans', sans-serif");
    expect(style["--kapi-font-heading"]).toBe("'Bricolage Grotesque', sans-serif");
  });

  it("sin declararla no aparece el token: nada cambia para quien no la usa", () => {
    const style = themeRootStyle({ font: "roboto", accent: "" }, { primary: "#0B2545" }) as Record<
      string,
      string
    >;
    expect(style["--kapi-font-heading"]).toBeUndefined();
  });

  it("si la persona eligió su fuente, la marca pierde las DOS", () => {
    // Elegir una familia es, muchas veces, una decisión de accesibilidad. Dejarle a la marca los
    // titulares la dejaría a medias.
    const style = themeRootStyle(
      { font: "system", accent: "", fontChosen: true },
      { font: "'Public Sans', sans-serif", fontHeading: "'Bricolage Grotesque', sans-serif" }
    ) as Record<string, string>;
    expect(style["--kapi-font"]).toBe(FONTS.system);
    expect(style["--kapi-font-heading"]).toBeUndefined();
  });
});

describe("brandTheme.fontMono: la familia monoespaciada de la identidad", () => {
  it("emite --kapi-font-mono; sin declararla no aparece", () => {
    const con = themeRootStyle(
      { font: "roboto", accent: "" },
      { fontMono: "'Geist Mono', monospace" }
    ) as Record<string, string>;
    expect(con["--kapi-font-mono"]).toBe("'Geist Mono', monospace");
    const sin = themeRootStyle({ font: "roboto", accent: "" }, { primary: "#0B2545" }) as Record<
      string,
      string
    >;
    expect(sin["--kapi-font-mono"]).toBeUndefined();
  });

  it("la fuente que eligió la persona no la quita: esa elección es de lectura, no de código", () => {
    const style = themeRootStyle(
      { font: "system", accent: "", fontChosen: true },
      { font: "'Public Sans', sans-serif", fontMono: "'Geist Mono', monospace" }
    ) as Record<string, string>;
    expect(style["--kapi-font"]).toBe(FONTS.system);
    expect(style["--kapi-font-mono"]).toBe("'Geist Mono', monospace");
  });
});

describe("brandTheme.tokens: la marca fija un derivado sin !important", () => {
  const base = { font: "roboto" as const, accent: "" };

  it("cambiar el color base de la marca mueve sus derivados (borde, divisor, texto apagado)", () => {
    const a = themeRootStyle({ ...base, theme: "light" }, { line: "#ece8f7", ink: "#342f4a" }) as Record<
      string,
      string
    >;
    const b = themeRootStyle({ ...base, theme: "light" }, { line: "#c0d6d0", ink: "#10302a" }) as Record<
      string,
      string
    >;
    for (const token of ["--kapi-border", "--kapi-border-control", "--kapi-divider", "--kapi-muted"])
      expect(b[token], token).not.toBe(a[token]);
  });

  it("un derivado fijado en `tokens` gana sobre el calculado, y los demás siguen derivándose", () => {
    const derived = themeRootStyle({ ...base, theme: "light" }, { line: "#c0d6d0" }) as Record<
      string,
      string
    >;
    const pinned = themeRootStyle(
      { ...base, theme: "light" },
      { line: "#c0d6d0", tokens: { "--kapi-border": "#dddddd", "--kapi-success-bg": "#eefaf3" } }
    ) as Record<string, string>;
    expect(pinned["--kapi-border"]).toBe("#dddddd");
    expect(pinned["--kapi-success-bg"]).toBe("#eefaf3");
    expect(pinned["--kapi-divider"]).toBe(derived["--kapi-divider"]);
  });

  it("por esquema: cada mitad fija sus derivados y no se filtran a la otra", () => {
    const brand = {
      light: { primary: "#0f766e", tokens: { "--kapi-muted": "#5c6b68" } },
      dark: { primary: "#5eead4", tokens: { "--kapi-muted": "#9fb3ae" } }
    };
    const light = themeRootStyle({ ...base, theme: "light" }, brand) as Record<string, string>;
    const dark = themeRootStyle({ ...base, theme: "dark" }, brand) as Record<string, string>;
    expect(light["--kapi-muted"]).toBe("#5c6b68");
    expect(dark["--kapi-muted"]).toBe("#9fb3ae");
  });

  it("lo que deriva la persona (tema propio) le gana a lo que fijó la marca", () => {
    const style = themeRootStyle(
      { ...base, theme: "light", customTheme: { line: "#334455" } },
      { tokens: { "--kapi-border": "#dddddd", "--kapi-radius-md": "4px" } }
    ) as Record<string, string>;
    expect(style["--kapi-border"]).not.toBe("#dddddd");
    // Un token que la persona no movió sigue siendo el de la marca.
    expect(style["--kapi-radius-md"]).toBe("4px");
  });

  it("ignora claves que no son tokens y valores vacíos", () => {
    const style = themeRootStyle(base, {
      tokens: { "--kapi-border": "  ", color: "red" } as Record<`--kapi-${string}`, string>
    }) as Record<string, string>;
    expect(style).toEqual({ "--kapi-font": FONTS.roboto });
  });
});
