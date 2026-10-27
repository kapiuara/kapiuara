import { describe, expect, it } from "vitest";
import { buttonClasses } from "./KapiButton";

describe("buttonClasses", () => {
  it("devuelve sólo la clase base por defecto", () => {
    expect(buttonClasses()).toBe("kapi-btn");
  });

  it("compone variante, tamaño y flags", () => {
    expect(buttonClasses({ variant: "primary", size: "lg", bordered: true })).toBe(
      "kapi-btn kapi-btn--primary kapi-btn--lg kapi-btn--bordered"
    );
  });

  it("ignora el tamaño md y agrega className al final", () => {
    expect(buttonClasses({ size: "md", iconOnly: true, className: "extra" })).toBe(
      "kapi-btn kapi-btn--iconbtn extra"
    );
  });

  it("loading suma is-loading antes del className", () => {
    expect(buttonClasses({ loading: true, className: "extra" })).toBe("kapi-btn is-loading extra");
  });
});
