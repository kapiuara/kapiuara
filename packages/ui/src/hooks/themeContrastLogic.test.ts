import { tokens, tokensDark } from "@kapiuara/tokens";
import { describe, expect, it } from "vitest";
import { checkThemeContrast } from "./themeContrastLogic";
import { deriveTheme } from "./themeDeriveLogic";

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
});
