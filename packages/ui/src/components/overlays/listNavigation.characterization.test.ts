import { describe, expect, it } from "vitest";
import { findTypeaheadIndex, nextActiveIndex } from "../inputs/selectLogic";
import { nextRadioIndex } from "../inputs/segmentedLogic";
import { nextChipIndex } from "../navigation/filterChipsLogic";
import { nextTabId } from "../navigation/tabsLogic";
import { matchTypeahead, type KapiTreeVisibleNode } from "../navigation/treeLogic";
import type { KapiMenuItem } from "./KapiContextMenu";
import { matchMenuTypeahead } from "./menuButtonLogic";
import { menuKeyIntent } from "./menuKeyboardLogic";

/* Caracterización (S13): el comportamiento de teclado de cada lista ANTES de unificarlas en un solo motor
   (`nextEnabledIndex` + `navKeyOf` + `findTypeaheadMatch`). Cada fila fija lo que hace hoy: qué teclas
   navega cada una, vuelta en los extremos, qué pasa desde un actual deshabilitado o inexistente y cómo
   busca el typeahead. Nada de esto debe cambiar con la unificación. */

const KEYS = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End", "PageDown", "a"] as const;

describe("qué teclas navega cada lista", () => {
  it("menús (menuKeyIntent): solo el eje vertical + Home/End", () => {
    expect(KEYS.map((k) => menuKeyIntent(k))).toEqual([
      { kind: "move", dir: "next" },
      { kind: "move", dir: "prev" },
      { kind: "none" },
      { kind: "none" },
      { kind: "move", dir: "first" },
      { kind: "move", dir: "last" },
      { kind: "none" },
      { kind: "none" }
    ]);
  });

  it("pestañas (nextTabId): solo el eje horizontal + Home/End", () => {
    const ids = ["a", "b", "c"] as const;
    expect(KEYS.map((k) => nextTabId(ids, "b", k))).toEqual([
      undefined,
      undefined,
      "c",
      "a",
      "a",
      "c",
      undefined,
      undefined
    ]);
  });

  it("chips y radios (nextChipIndex, nextRadioIndex): los dos ejes + Home/End", () => {
    expect(KEYS.map((k) => nextChipIndex(1, 3, k))).toEqual([2, 0, 2, 0, 0, 2, null, null]);
    expect(KEYS.map((k) => nextRadioIndex(3, 1, k))).toEqual([2, 0, 2, 0, 0, 2, undefined, undefined]);
  });
});

describe("vuelta en los extremos y deshabilitados", () => {
  const off1 = (i: number) => i === 1;

  it("todas dan la vuelta y saltean los deshabilitados", () => {
    expect(nextTabId(["a", "b", "c"], "c", "ArrowRight")).toBe("a");
    expect(nextTabId(["a", "b", "c"], "a", "ArrowLeft")).toBe("c");
    expect(nextChipIndex(0, 3, "ArrowRight", off1)).toBe(2);
    expect(nextChipIndex(2, 3, "ArrowRight", off1)).toBe(0);
    expect(nextRadioIndex(3, 2, "ArrowLeft", off1)).toBe(0);
  });

  it("tabs/chips/radios: desde un actual deshabilitado entran por el extremo (no por el vecino)", () => {
    expect(nextTabId(["a", "b", "c", "d"], "b", "ArrowRight", (id) => id === "b")).toBe("a");
    expect(nextTabId(["a", "b", "c", "d"], "b", "ArrowLeft", (id) => id === "b")).toBe("d");
    expect(nextChipIndex(1, 4, "ArrowRight", off1)).toBe(0);
    expect(nextRadioIndex(4, 1, "ArrowLeft", off1)).toBe(3);
  });

  it("tabs/chips/radios: sin actual (-1) entran por el extremo; sin habilitados no hay a dónde ir", () => {
    expect(nextChipIndex(-1, 3, "ArrowRight")).toBe(0);
    expect(nextRadioIndex(3, -1, "ArrowLeft")).toBe(2);
    expect(nextChipIndex(0, 2, "ArrowRight", () => true)).toBeNull();
    expect(nextRadioIndex(2, 0, "End", () => true)).toBeUndefined();
    expect(nextTabId(["a"], "a", "End", () => true)).toBeUndefined();
  });

  it("select (nextActiveIndex): desde un actual deshabilitado sigue por su posición (el vecino)", () => {
    const items = [{}, { disabled: true }, {}, {}];
    expect(nextActiveIndex(1, "next", items)).toBe(2);
    expect(nextActiveIndex(1, "prev", items)).toBe(0);
    expect(nextActiveIndex(-1, "next", items)).toBe(0);
    expect(nextActiveIndex(-1, "prev", items)).toBe(3);
    expect(nextActiveIndex(9, "next", items)).toBe(0);
    expect(nextActiveIndex(9, "prev", items)).toBe(3);
    expect(nextActiveIndex(3, "next", items)).toBe(0);
    expect(nextActiveIndex(0, "first", [{ disabled: true }, {}])).toBe(1);
    expect(nextActiveIndex(0, "last", [{}, { disabled: true }])).toBe(0);
    expect(nextActiveIndex(0, "next", [{ disabled: true }])).toBe(-1);
  });
});

describe("typeahead", () => {
  const menu: KapiMenuItem[] = [
    { label: "Abrir" },
    { label: "Archivar", disabled: true },
    { label: "Anclar" },
    { sep: true },
    { label: "Borrar" },
    { label: "Ámbito" }
  ];
  const node = (id: string, label: string): KapiTreeVisibleNode => ({
    node: { id, label },
    level: 1,
    setSize: 1,
    posInSet: 1,
    parentId: null
  });
  const tree = [node("1", "Abrir"), node("2", "Anclar"), node("3", "Borrar"), node("4", "Ámbito")];
  const options = [
    { value: "1", label: "Abrir" },
    { value: "2", label: "Archivar", disabled: true },
    { value: "3", label: "Anclar" },
    { value: "4", label: "Aa doble" },
    { value: "5", label: "Ámbito" }
  ];

  it("menú: una letra avanza desde el siguiente, saltea deshabilitados y no distingue acentos", () => {
    expect(matchMenuTypeahead(menu, 0, "a")).toBe(2);
    expect(matchMenuTypeahead(menu, 2, "a")).toBe(5);
    expect(matchMenuTypeahead(menu, 5, "a")).toBe(0);
    expect(matchMenuTypeahead(menu, 0, "b")).toBe(4);
    expect(matchMenuTypeahead(menu, 0, "z")).toBe(-1);
  });

  it("menú: varias letras pueden quedarse en el actual; repetir la letra recorre", () => {
    expect(matchMenuTypeahead(menu, 0, "ab")).toBe(0);
    expect(matchMenuTypeahead(menu, 0, "aa")).toBe(2);
    expect(matchMenuTypeahead(menu, 2, "aaa")).toBe(5);
  });

  it("menú: desde ningún ítem o desde uno deshabilitado busca desde arriba", () => {
    expect(matchMenuTypeahead(menu, -1, "a")).toBe(0);
    expect(matchMenuTypeahead(menu, 1, "a")).toBe(0);
    expect(matchMenuTypeahead(menu, 1, "an")).toBe(2);
  });

  it("árbol: mismas reglas que el menú", () => {
    expect(matchTypeahead(tree, 0, "a")).toBe("2");
    expect(matchTypeahead(tree, 3, "a")).toBe("1");
    expect(matchTypeahead(tree, 0, "ab")).toBe("1");
    expect(matchTypeahead(tree, 0, "aa")).toBe("2");
    expect(matchTypeahead(tree, 0, "z")).toBeNull();
    expect(matchTypeahead([], 0, "a")).toBeNull();
  });

  it("select: una letra avanza; varias extienden el prefijo; repetir la letra NO recorre", () => {
    expect(findTypeaheadIndex(options, "a", 0)).toBe(2);
    expect(findTypeaheadIndex(options, "a", 4)).toBe(0);
    expect(findTypeaheadIndex(options, "an", 0)).toBe(2);
    expect(findTypeaheadIndex(options, "ab", 0)).toBe(0);
    expect(findTypeaheadIndex(options, "aa", 0)).toBe(3);
    expect(findTypeaheadIndex(options, "a", -1)).toBe(0);
    expect(findTypeaheadIndex(options, "z", 0)).toBe(-1);
  });

  it("select: desde un actual deshabilitado sigue por su posición", () => {
    expect(findTypeaheadIndex(options, "a", 1)).toBe(2);
    expect(findTypeaheadIndex(options, "ar", 1)).toBe(-1);
  });
});
