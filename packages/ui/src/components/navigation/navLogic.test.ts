import { describe, expect, it } from "vitest";
import { navHasIndicator, navModifiers } from "./navLogic";

describe("navModifiers", () => {
  it("por defecto sólo escribe la variante underline", () => {
    expect(navModifiers()).toEqual(["kapi-nav--underline"]);
  });

  it("cada variante tiene su clase", () => {
    expect(navModifiers({ variant: "pills" })).toEqual(["kapi-nav--pills"]);
    expect(navModifiers({ variant: "tabs" })).toEqual(["kapi-nav--tabs"]);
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
    expect(navModifiers({ tone: "primary" })).toEqual(["kapi-nav--underline"]);
    expect(navModifiers({ tone: "danger" })).toEqual(["kapi-nav--underline", "kapi-nav--danger"]);
    expect(navModifiers({ tone: "neutral" })).toEqual(["kapi-nav--underline", "kapi-nav--neutral"]);
  });

  it("una familia propia de la app lleva --family (el color llega por style)", () => {
    expect(navModifiers({ tone: "ucuBlue" as never })).toEqual(["kapi-nav--underline", "kapi-nav--family"]);
  });
});

describe("navHasIndicator", () => {
  it("underline y pills deslizan el indicador; tabs no", () => {
    expect(navHasIndicator()).toBe(true);
    expect(navHasIndicator("pills")).toBe(true);
    expect(navHasIndicator("tabs")).toBe(false);
  });
});
