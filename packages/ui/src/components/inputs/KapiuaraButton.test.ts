import { describe, expect, it } from "vitest";
import { buttonClasses } from "./KapiuaraButton";

describe("buttonClasses", () => {
  it("devuelve sólo la clase base por defecto", () => {
    expect(buttonClasses()).toBe("kapiuara-btn");
  });

  it("compone variante, tamaño y flags", () => {
    expect(buttonClasses({ variant: "primary", size: "lg", bordered: true })).toBe(
      "kapiuara-btn kapiuara-btn--primary kapiuara-btn--lg kapiuara-btn--bordered"
    );
  });

  it("ignora el tamaño md y agrega className al final", () => {
    expect(buttonClasses({ size: "md", iconOnly: true, className: "extra" })).toBe(
      "kapiuara-btn kapiuara-btn--iconbtn extra"
    );
  });
});
