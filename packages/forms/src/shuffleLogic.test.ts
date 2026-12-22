import { describe, expect, it } from "vitest";
import { shuffleItems } from "./shuffleLogic";

const items = (ids: string[]) => ids.map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((item) => item.id);
const TEN = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

describe("shuffleItems", () => {
  it("da el mismo orden para la misma semilla", () => {
    expect(ids(shuffleItems(items(TEN), "persona-1:p1"))).toEqual(
      ids(shuffleItems(items(TEN), "persona-1:p1"))
    );
  });

  it("el orden de una semilla queda fijado: no cambia entre versiones", () => {
    // Si este valor cambia, quien vuelve a un cuestionario a medias lo encuentra en otro orden.
    expect(ids(shuffleItems(items(TEN), "persona-1:p1")).join("")).toBe("abidcgfhej");
  });

  it("da órdenes distintos para semillas distintas", () => {
    const orders = new Set(
      ["s1", "s2", "s3", "s4", "s5", "s6"].map((seed) => ids(shuffleItems(items(TEN), seed)).join(""))
    );
    expect(orders.size).toBeGreaterThan(3);
  });

  it("conserva todos los ítems, sin repetir ni perder ninguno", () => {
    expect(ids(shuffleItems(items(TEN), "x")).sort()).toEqual(TEN);
  });

  it("no modifica la lista que recibe", () => {
    const original = items(TEN);
    shuffleItems(original, "x");
    expect(ids(original)).toEqual(TEN);
  });

  it("«Otro» conserva su lugar", () => {
    for (const seed of ["s1", "s2", "s3", "s4", "s5"]) {
      const result = ids(shuffleItems(items([...TEN, "other"]), seed));
      expect(result[10]).toBe("other");
    }
  });

  it("un ítem fijo conserva su lugar, esté donde esté", () => {
    const list = [
      { id: "a" },
      { id: "b" },
      { id: "none", fixed: true },
      { id: "c" },
      { id: "d" },
      { id: "e" }
    ];
    for (const seed of ["s1", "s2", "s3", "s4", "s5"]) {
      const result = ids(shuffleItems(list, seed));
      expect(result[2]).toBe("none");
      expect([...result].sort()).toEqual(["a", "b", "c", "d", "e", "none"]);
    }
  });

  it("una lista vacía o de un solo ítem queda igual", () => {
    expect(shuffleItems([], "x")).toEqual([]);
    expect(ids(shuffleItems(items(["a"]), "x"))).toEqual(["a"]);
  });
});
