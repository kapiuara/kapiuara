import { describe, expect, it } from "vitest";
import { productCardClasses, productCardDescribedBy, productInitial } from "./productCardLogic";

describe("productInitial", () => {
  it("la primera letra en mayúscula, sin los espacios del principio", () => {
    expect(productInitial("  biblioteca")).toBe("B");
    expect(productInitial("Órbita")).toBe("Ó");
  });
  it("no parte un carácter compuesto (emoji o surrogate)", () => {
    expect(productInitial("😀 Fiesta")).toBe("😀");
  });
  it("un nombre vacío no tiene inicial", () => {
    expect(productInitial("   ")).toBe("");
  });
});

describe("productCardClasses", () => {
  it("base, con el estado no disponible sólo si se pide y la clase del consumidor al final", () => {
    expect(productCardClasses()).toBe("kapi-productcard");
    expect(productCardClasses({ unavailable: true, className: "mia" })).toBe(
      "kapi-productcard kapi-productcard--unavailable mia"
    );
  });

  it("logoOnly suma su modificador antes de la clase del consumidor", () => {
    expect(productCardClasses({ logoOnly: true, className: "mia" })).toBe(
      "kapi-productcard kapi-productcard--logo-only mia"
    );
  });
});

describe("productCardDescribedBy", () => {
  it("une los ids presentes y el del consumidor; sin ninguno, `undefined`", () => {
    expect(productCardDescribedBy(["a", undefined, "b"])).toBe("a b");
    expect(productCardDescribedBy([undefined, undefined])).toBeUndefined();
  });
});
