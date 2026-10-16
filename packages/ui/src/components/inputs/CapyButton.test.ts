import { describe, expect, it } from "vitest";
import { buttonClasses } from "./CapyButton";

describe("buttonClasses", () => {
  it("devuelve sólo la clase base por defecto", () => {
    expect(buttonClasses()).toBe("capy-btn");
  });

  it("compone variante, tamaño y flags", () => {
    expect(buttonClasses({ variant: "primary", size: "lg", bordered: true })).toBe(
      "capy-btn capy-btn--primary capy-btn--lg capy-btn--bordered"
    );
  });

  it("ignora el tamaño md y agrega className al final", () => {
    expect(buttonClasses({ size: "md", iconOnly: true, className: "extra" })).toBe(
      "capy-btn capy-btn--iconbtn extra"
    );
  });
});
