import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  formatHex,
  mixColors,
  parseColor,
  readableForeground,
  relativeLuminance,
  type KapiRgbColor
} from "./colorLogic";

const c = (input: string): KapiRgbColor => {
  const color = parseColor(input);
  if (!color) throw new Error(`unparseable fixture: ${input}`);
  return color;
};

describe("parseColor", () => {
  it("lee hex de 3, 6 y 8 dígitos", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("#f4f2fb")).toEqual({ r: 244, g: 242, b: 251, a: 1 });
    expect(parseColor("#00000080")?.a).toBeCloseTo(128 / 255, 5);
  });

  it("lee rgb() y rgba() con comas, espacios y alfa en número o porcentaje", () => {
    expect(parseColor("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor("rgba(10,20,30,0.5)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor("rgb(10 20 30 / 25%)")).toEqual({ r: 10, g: 20, b: 30, a: 0.25 });
    expect(parseColor("  RGB(300, -5, 0)  ")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it("devuelve null ante lo que no entiende, sin tirar", () => {
    for (const bad of [
      "",
      "red",
      "#ggg",
      "#ffff",
      "#fffff",
      "fff",
      "rgb(1,2)",
      "hsl(0 0% 0%)",
      "color-mix(in srgb, red, blue)"
    ]) {
      expect(parseColor(bad), bad).toBeNull();
    }
  });
});

describe("relativeLuminance (valores de WCAG 2.1)", () => {
  it("negro es 0 y blanco es 1", () => {
    expect(relativeLuminance(c("#000"))).toBe(0);
    expect(relativeLuminance(c("#fff"))).toBeCloseTo(1, 10);
  });

  it("usa los coeficientes y la corrección gamma de la especificación", () => {
    expect(relativeLuminance(c("#ff0000"))).toBeCloseTo(0.2126, 4);
    expect(relativeLuminance(c("#00ff00"))).toBeCloseTo(0.7152, 4);
    expect(relativeLuminance(c("#0000ff"))).toBeCloseTo(0.0722, 4);
    expect(relativeLuminance(c("#808080"))).toBeCloseTo(0.2159, 4);
  });
});

describe("contrastRatio (pares conocidos)", () => {
  it("negro sobre blanco es 21:1", () => {
    expect(contrastRatio(c("#000"), c("#fff"))).toBeCloseTo(21, 10);
  });

  it("blanco sobre blanco es 1:1", () => {
    expect(contrastRatio(c("#fff"), c("#fff"))).toBeCloseTo(1, 10);
  });

  it("#767676 sobre blanco es ~4.54:1 y #777777 queda en 4.48:1 (el borde del AA)", () => {
    expect(contrastRatio(c("#767676"), c("#fff"))).toBeCloseTo(4.54, 2);
    expect(contrastRatio(c("#777"), c("#fff"))).toBeCloseTo(4.48, 2);
  });

  it("es simétrica", () => {
    expect(contrastRatio(c("#767676"), c("#fff"))).toBe(contrastRatio(c("#fff"), c("#767676")));
  });
});

describe("mixColors", () => {
  it("pct es cuánto de `a` entra", () => {
    expect(formatHex(mixColors(c("#fff"), c("#000"), 100))).toBe("#ffffff");
    expect(formatHex(mixColors(c("#fff"), c("#000"), 0))).toBe("#000000");
    expect(formatHex(mixColors(c("#fff"), c("#000"), 50))).toBe("#808080");
    expect(formatHex(mixColors(c("#ff0000"), c("#0000ff"), 25))).toBe("#4000bf");
  });

  it("acota pct a 0-100", () => {
    expect(formatHex(mixColors(c("#fff"), c("#000"), 500))).toBe("#ffffff");
    expect(formatHex(mixColors(c("#fff"), c("#000"), -5))).toBe("#000000");
  });
});

describe("readableForeground", () => {
  const white = c("#fff");
  const black = c("#000");

  it("elige blanco sobre oscuro y negro sobre claro", () => {
    expect(readableForeground(c("#14121d"), [black, white])).toBe(white);
    expect(readableForeground(c("#ffeb3b"), [white, black])).toBe(black);
  });

  it("el primer candidato gana un empate", () => {
    expect(readableForeground(c("#808080"), [white, white])).toBe(white);
  });
});

describe("formatHex", () => {
  it("redondea y acota los canales", () => {
    expect(formatHex({ r: 0.4, g: 255.6, b: -3, a: 1 })).toBe("#00ff00");
  });
});
