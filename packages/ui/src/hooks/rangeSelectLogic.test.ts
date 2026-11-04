import { describe, expect, it } from "vitest";
import { extendRange, toggleWithRange } from "./rangeSelectLogic";

const ids = ["a", "b", "c", "d", "e"];
const set = (...xs: string[]) => new Set(xs);

describe("toggleWithRange", () => {
  it("sin Shift alterna el destino y lo deja como ancla", () => {
    expect(toggleWithRange({ selected: set("a"), ids, anchor: null, target: "c", shift: false })).toEqual({
      selected: set("a", "c"),
      anchor: "c"
    });
    expect(toggleWithRange({ selected: set("a", "c"), ids, anchor: "a", target: "c", shift: false })).toEqual(
      {
        selected: set("a"),
        anchor: "c"
      }
    );
  });

  it("con Shift aplica al tramo el estado nuevo del destino y conserva el ancla", () => {
    expect(toggleWithRange({ selected: set("b"), ids, anchor: "b", target: "d", shift: true })).toEqual({
      selected: set("b", "c", "d"),
      anchor: "b"
    });
    // Destino ya marcado: el tramo se desmarca entero.
    expect(
      toggleWithRange({ selected: set("a", "b", "c", "d"), ids, anchor: "b", target: "d", shift: true })
    ).toEqual({ selected: set("a"), anchor: "b" });
  });

  it("con Shift sin ancla, o con el ancla fuera de la lista, alterna solo el destino", () => {
    expect(toggleWithRange({ selected: set(), ids, anchor: null, target: "d", shift: true })).toEqual({
      selected: set("d"),
      anchor: "d"
    });
    expect(toggleWithRange({ selected: set(), ids, anchor: "x", target: "d", shift: true })).toEqual({
      selected: set("d"),
      anchor: "d"
    });
  });

  it("isSelectable deja afuera del tramo (y del clic suelto) a los ids no elegibles", () => {
    const isSelectable = (id: string) => id !== "c";
    expect(
      toggleWithRange({ selected: set(), ids, anchor: "a", target: "e", shift: true, isSelectable })
    ).toEqual({ selected: set("a", "b", "d", "e"), anchor: "a" });
    expect(
      toggleWithRange({ selected: set(), ids, anchor: null, target: "c", shift: false, isSelectable })
    ).toEqual({ selected: set(), anchor: null });
  });

  it("no muta la selección recibida", () => {
    const selected = set("a");
    toggleWithRange({ selected, ids, anchor: "a", target: "c", shift: true });
    expect(selected).toEqual(set("a"));
  });
});

describe("extendRange", () => {
  it("marca el tramo entre el ancla y el destino sin tocar lo de afuera", () => {
    expect(extendRange({ selected: set("e"), ids, anchor: "b", target: "c" })).toEqual(set("b", "c", "e"));
    expect(extendRange({ selected: set(), ids, anchor: "d", target: "b" })).toEqual(set("b", "c", "d"));
  });

  it("respeta isSelectable y devuelve una copia si falta un extremo", () => {
    expect(
      extendRange({ selected: set(), ids, anchor: "a", target: "c", isSelectable: (id) => id !== "b" })
    ).toEqual(set("a", "c"));
    expect(extendRange({ selected: set("a"), ids, anchor: "x", target: "c" })).toEqual(set("a"));
  });
});
