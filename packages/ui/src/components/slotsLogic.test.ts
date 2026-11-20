import { describe, expect, it } from "vitest";
import { mergeClasses, slot, slotName } from "./slotsLogic";
import { CARD_SLOTS } from "./layout/cardSlots";

describe("slotName", () => {
  it("la raíz se llama como el componente", () => {
    expect(slotName("card", "root")).toBe("card");
  });
  it("una parte es componente-parte, con la parte en kebab-case", () => {
    expect(slotName("table", "scrollArea")).toBe("table-scroll-area");
    expect(slotName("card", "header")).toBe("card-header");
  });
});

describe("slot", () => {
  it("emite la clase interna de la parte y el data-slot estable", () => {
    expect(slot(CARD_SLOTS, "header")).toEqual({
      className: "kapi-panelcard__head",
      "data-slot": "card-header"
    });
  });
  it("orden de clases: la de la parte, las del componente, y la del consumidor al final", () => {
    expect(slot(CARD_SLOTS, "header", { header: "mine" }, "own").className).toBe(
      "kapi-panelcard__head own mine"
    );
  });
  it("no repite una clase que el componente ya trae (la raíz)", () => {
    expect(slot(CARD_SLOTS, "root", undefined, "kapi-card kapi-panelcard").className).toBe(
      "kapi-card kapi-panelcard"
    );
  });
  it("una parte sin clase interna sólo lleva lo que se le pasa", () => {
    expect(slot(CARD_SLOTS, "title")).toEqual({ className: undefined, "data-slot": "card-title" });
    expect(slot(CARD_SLOTS, "title", { title: "t" }).className).toBe("t");
  });
  it("ignora clases vacías y undefined", () => {
    expect(slot(CARD_SLOTS, "body", { body: undefined }, undefined, false, "").className).toBe(
      "kapi-card__body"
    );
  });
  it("el classNames de OTRA parte no se cuela", () => {
    expect(slot(CARD_SLOTS, "body", { header: "h" }).className).toBe("kapi-card__body");
  });
});

describe("mergeClasses", () => {
  it("une sin repetir, en orden, y sin vacías", () => {
    expect(mergeClasses("a b", undefined, "b  c", false, "")).toBe("a b c");
  });
  it("sin nada devuelve undefined (no un class vacío)", () => {
    expect(mergeClasses(undefined, "", false, null)).toBeUndefined();
  });
});

describe("slot: una parte inexistente es un error de ejecución con nombre", () => {
  it("lo dice con el componente y la parte", () => {
    // @ts-expect-error `nope` no es una parte de la card (en compilación ya falla).
    expect(() => slot(CARD_SLOTS, "nope")).toThrow('slot(): "card" no declara la parte "nope"');
  });
});
