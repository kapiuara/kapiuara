import { describe, expect, it } from "vitest";
import { navHasIndicator, navModifiers, navTabTarget } from "./navLogic";

describe("navModifiers", () => {
  it("por defecto escribe la variante underline y el tamaño md (el tamaño se lee siempre en la clase)", () => {
    expect(navModifiers()).toEqual(["kapi-nav--underline", "kapi-nav--md"]);
  });

  it("cada variante tiene su clase", () => {
    expect(navModifiers({ variant: "pills" })).toEqual(["kapi-nav--pills", "kapi-nav--md"]);
    expect(navModifiers({ variant: "tabs" })).toEqual(["kapi-nav--tabs", "kapi-nav--md"]);
  });

  it("orientación, escala y reparto fuera del default suman su modificador", () => {
    expect(navModifiers({ orientation: "vertical", size: "sm", justify: "justified" })).toEqual([
      "kapi-nav--underline",
      "kapi-nav--vertical",
      "kapi-nav--sm",
      "kapi-nav--justified"
    ]);
    expect(navModifiers({ size: "lg", justify: "fill" })).toEqual([
      "kapi-nav--underline",
      "kapi-nav--lg",
      "kapi-nav--fill"
    ]);
  });

  it("primary es el default; los demás tonos escriben su clase", () => {
    expect(navModifiers({ tone: "primary" })).toEqual(["kapi-nav--underline", "kapi-nav--md"]);
    expect(navModifiers({ tone: "danger" })).toEqual([
      "kapi-nav--underline",
      "kapi-nav--md",
      "kapi-nav--danger"
    ]);
    expect(navModifiers({ tone: "neutral" })).toEqual([
      "kapi-nav--underline",
      "kapi-nav--md",
      "kapi-nav--neutral"
    ]);
  });

  it("una familia propia de la app lleva --family (el color llega por style)", () => {
    expect(navModifiers({ tone: "ucuBlue" as never })).toEqual([
      "kapi-nav--underline",
      "kapi-nav--md",
      "kapi-nav--family"
    ]);
  });
});

describe("navHasIndicator", () => {
  it("underline y pills deslizan el indicador; tabs no", () => {
    expect(navHasIndicator()).toBe(true);
    expect(navHasIndicator("pills")).toBe(true);
    expect(navHasIndicator("tabs")).toBe(false);
  });
});

describe("navTabTarget", () => {
  it("las flechas del eje mueven con vuelta y saltean las apagadas; Home/End a los extremos", () => {
    const off = [false, true, false, false];
    expect(navTabTarget("ArrowRight", 0, off)).toBe(2);
    expect(navTabTarget("ArrowLeft", 0, off)).toBe(3);
    expect(navTabTarget("ArrowRight", 3, off)).toBe(0);
    expect(navTabTarget("Home", 3, off)).toBe(0);
    expect(navTabTarget("End", 0, off)).toBe(3);
  });

  it("el eje sigue a la orientación y una tecla ajena no navega", () => {
    expect(navTabTarget("ArrowDown", 0, [false, false])).toBeNull();
    expect(navTabTarget("ArrowDown", 0, [false, false], "vertical")).toBe(1);
    expect(navTabTarget("ArrowRight", 0, [false, false], "vertical")).toBeNull();
    expect(navTabTarget("a", 0, [false, false])).toBeNull();
  });

  it("sin pestañas elegibles no hay destino", () => {
    expect(navTabTarget("ArrowRight", 0, [true, true])).toBeNull();
  });
});
