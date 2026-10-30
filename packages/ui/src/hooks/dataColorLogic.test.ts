import { describe, expect, it } from "vitest";
import { parseColor } from "./colorLogic";
import { cvdDeltaE, oklabDeltaE, simulateCvd, toOklab, type KapiCvdKind } from "./dataColorLogic";

const c = (hex: string) => parseColor(hex)!;

/* The numbers below are not invented: they are what the reference validator of the dataviz
   method reports for these same colors. If an implementation detail drifts (the linearization
   threshold, a matrix row, the ×100 scale), these stop matching. */

describe("toOklab", () => {
  it("puts white at L 1 and black at L 0, both on the neutral axis", () => {
    const white = toOklab(c("#ffffff"));
    expect(white.l).toBeCloseTo(1, 3);
    expect(white.a).toBeCloseTo(0, 3);
    expect(white.b).toBeCloseTo(0, 3);

    const black = toOklab(c("#000000"));
    expect(black.l).toBeCloseTo(0, 3);
  });

  it("coloca el gris medio donde dice la transformación de Ottosson", () => {
    expect(toOklab(c("#808080")).l).toBeCloseTo(0.5999, 3);
  });

  it("con canales de 8 bits los dos umbrales de linealización dan lo mismo", () => {
    // Dato que explica por qué no hay test que los distinga: WCAG corta en 0,03928 y el sRGB
    // estándar en 0,04045, o sea entre 10,02 y 10,31 de un canal 0-255. No hay entero ahí, así
    // que ningún color de 8 bits cae en medio. Separarlos es por reproducibilidad de la fórmula,
    // no porque los números diverjan.
    const entre = [10, 11].map((ch) => ch / 255);
    expect(entre.every((v) => v < 0.03928 || v > 0.04045)).toBe(true);
  });
});

describe("oklabDeltaE", () => {
  it("is zero for a color against itself and symmetric otherwise", () => {
    expect(oklabDeltaE(c("#2a78d6"), c("#2a78d6"))).toBe(0);
    expect(oklabDeltaE(c("#2a78d6"), c("#eb6834"))).toBeCloseTo(oklabDeltaE(c("#eb6834"), c("#2a78d6")), 10);
  });

  it("reproduces the reference figure for normal vision", () => {
    // El validador de referencia reporta 19.6 para este par.
    expect(oklabDeltaE(c("#e87ba4"), c("#eda100"))).toBeCloseTo(19.6, 1);
  });
});

describe("simulateCvd", () => {
  it("leaves the achromatic axis alone", () => {
    for (const kind of ["protan", "deutan", "tritan"] as KapiCvdKind[]) {
      const grey = simulateCvd(c("#808080"), kind);
      expect(grey.r).toBeCloseTo(grey.g, 0);
      expect(grey.g).toBeCloseTo(grey.b, 0);
    }
  });

  it("collapses red and green for protanopia far more than for tritanopia", () => {
    const red = c("#e34948");
    const green = c("#008300");
    expect(cvdDeltaE(red, green, "protan")).toBeLessThan(cvdDeltaE(red, green, "tritan"));
  });
});

describe("cvdDeltaE", () => {
  it("reproduces the reference figures for the pairs the validator flags as worst", () => {
    // Paleta clara: el peor par adyacente bajo protanopía.
    expect(cvdDeltaE(c("#eda100"), c("#1baf7a"), "protan")).toBeCloseTo(9.1, 1);
    // Paleta oscura: idem.
    expect(cvdDeltaE(c("#c98500"), c("#199e70"), "protan")).toBeCloseTo(8.4, 1);
  });

  it("reproduces the tritan minimum over a whole pairlist", () => {
    // El validador reporta la tritanopía como el MÍNIMO sobre todos los pares adyacentes, no
    // sobre el par que nombra (ése es el peor bajo protan/deutan). Para la paleta clara de
    // referencia ese mínimo es 5.8, y de ahí sale la obligación de codificación secundaria.
    const claros = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
    const adyacentes = claros.slice(1).map((hex, i) => cvdDeltaE(c(claros[i]!), c(hex), "tritan"));
    expect(Math.min(...adyacentes)).toBeCloseTo(5.8, 1);
  });
});
