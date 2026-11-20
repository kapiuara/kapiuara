import { tokens, tokensDark } from "@kapiuara/tokens";
import { describe, expect, it } from "vitest";
import { checkThemeContrast } from "./themeContrastLogic";
import { deriveTheme } from "./themeDeriveLogic";
import { themeRootStyle } from "./useKapiTheme";

const light: Record<string, string> = { ...tokens };
const dark: Record<string, string> = { ...tokens, ...tokensDark };

describe("checkThemeContrast", () => {
  it("los dos temas que entrega el repo no tienen pares por debajo de 4.5:1", () => {
    expect(checkThemeContrast(light)).toEqual([]);
    expect(checkThemeContrast(dark)).toEqual([]);
  });

  it("un tema derivado de los defaults también pasa", () => {
    for (const base of ["light", "dark"] as const) {
      const resolved = { ...(base === "dark" ? dark : light), ...deriveTheme({ base, colors: {} }) };
      expect(checkThemeContrast(resolved), base).toEqual([]);
    }
  });

  it("mide la tinta sobre el TINTE, no sólo sobre el color sólido", () => {
    // El par que Material 3 llama `onPrimaryContainer` sobre `primaryContainer`. Acá son
    // `--kapi-primary-ink` sobre `--kapi-primary-bg`, y hasta que entró a la lista nadie lo
    // miraba: un acento custom podía dejarlo ilegible sin que el reporte dijera nada.
    const roto = { ...light, "--kapi-primary-ink": "#e9e8fa", "--kapi-primary-bg": "#ecebfb" };
    const fallo = checkThemeContrast(roto).find(
      (f) => f.foreground === "--kapi-primary-ink" && f.background === "--kapi-primary-bg"
    );
    expect(fallo, "el par tinta-sobre-tinte dejó de medirse").toBeDefined();
    expect(fallo?.ratio).toBeLessThan(4.5);
  });

  it("y ese par pasa en los dos temas que se entregan", () => {
    for (const [nombre, theme] of [
      ["claro", light],
      ["oscuro", dark]
    ] as const) {
      const fallo = checkThemeContrast(theme).find((f) => f.foreground === "--kapi-primary-ink");
      expect(fallo, nombre).toBeUndefined();
    }
  });

  it("un primario amarillo sale reportado, con su razón medida", () => {
    const resolved = { ...light, ...deriveTheme({ base: "light", colors: { primary: "#ffeb3b" } }) };
    const failures = checkThemeContrast(resolved);
    const onCard = failures.find((f) => f.foreground === "--kapi-primary" && f.background === "--kapi-card");
    expect(onCard).toBeDefined();
    expect(onCard?.ratio).toBeCloseTo(1.2, 1);
    expect(onCard?.ratio).toBeLessThan(4.5);
    expect(onCard?.threshold).toBe(4.5);
    // The derived -fg flips to dark ink, so the solid button itself stays legible.
    expect(failures.find((f) => f.foreground === "--kapi-primary-fg")).toBeUndefined();
  });

  it("un tema deliberadamente ilegible falla en muchos pares y viene ordenado del peor al mejor", () => {
    const failures = checkThemeContrast({
      ...light,
      "--kapi-ink": "#f0f0f0",
      "--kapi-bg": "#ffffff",
      "--kapi-card": "#ffffff"
    });
    expect(failures.length).toBeGreaterThan(0);
    const ratios = failures.map((f) => f.ratio);
    expect(ratios).toEqual([...ratios].sort((a, b) => a - b));
  });

  it("respeta un umbral propio", () => {
    expect(checkThemeContrast({ "--kapi-ink": "#767676", "--kapi-card": "#ffffff" })).toEqual([]);
    const strict = checkThemeContrast(
      { "--kapi-ink": "#767676", "--kapi-card": "#ffffff" },
      { threshold: 7 }
    );
    expect(strict).toHaveLength(1);
    expect(strict[0]).toMatchObject({ foreground: "--kapi-ink", background: "--kapi-card", threshold: 7 });
    expect(strict[0]?.ratio).toBeCloseTo(4.54, 2);
  });

  it("salta los pares con tokens ausentes o sin resolver, sin tirar", () => {
    expect(checkThemeContrast({})).toEqual([]);
    expect(
      checkThemeContrast({
        "--kapi-primary": "color-mix(in srgb, red 50%, white)",
        "--kapi-card": "var(--x)"
      })
    ).toEqual([]);
  });

  it("una marca por esquema, resuelta por cada esquema, no deja pares por debajo de 4.5:1", () => {
    const brand = {
      light: { primary: "#0f766e", bg: "#f3f8f7", card: "#ffffff", ink: "#10211f" },
      dark: { primary: "#5eead4", bg: "#0b1f1c", card: "#12302b", ink: "#e6f4f1" }
    };
    for (const theme of ["light", "dark"] as const) {
      const base = theme === "dark" ? dark : light;
      const style = themeRootStyle({ font: "roboto", accent: "", theme }, brand) as Record<string, string>;
      expect(checkThemeContrast({ ...base, ...style }), theme).toEqual([]);
    }
  });
});
