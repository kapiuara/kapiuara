import { describe, expect, it } from "vitest";
import {
  enabledIndexes,
  findTypeaheadMatch,
  initialMenuFocus,
  isTypeaheadKey,
  menuKeyIntent,
  navKeyOf,
  nextEnabledIndex
} from "./menuKeyboardLogic";

describe("menuKeyIntent", () => {
  it("las flechas, Home y End mueven el foco", () => {
    expect(menuKeyIntent("ArrowDown")).toEqual({ kind: "move", dir: "next" });
    expect(menuKeyIntent("ArrowUp")).toEqual({ kind: "move", dir: "prev" });
    expect(menuKeyIntent("Home")).toEqual({ kind: "move", dir: "first" });
    expect(menuKeyIntent("End")).toEqual({ kind: "move", dir: "last" });
  });
  it("Escape cierra y devuelve el foco; Tab cierra sin devolverlo", () => {
    expect(menuKeyIntent("Escape")).toEqual({ kind: "close", returnFocus: true });
    expect(menuKeyIntent("Tab")).toEqual({ kind: "close", returnFocus: false });
  });
  it("el resto de las teclas no hace nada (Enter/Espacio los resuelve el botón nativo)", () => {
    expect(menuKeyIntent("Enter")).toEqual({ kind: "none" });
    expect(menuKeyIntent(" ")).toEqual({ kind: "none" });
    expect(menuKeyIntent("a")).toEqual({ kind: "none" });
  });
});

describe("nextEnabledIndex", () => {
  const enabled = [0, 2, 3];
  it("avanza y retrocede con vuelta, salteando los no habilitados", () => {
    expect(nextEnabledIndex(0, "next", enabled)).toBe(2);
    expect(nextEnabledIndex(3, "next", enabled)).toBe(0);
    expect(nextEnabledIndex(2, "prev", enabled)).toBe(0);
    expect(nextEnabledIndex(0, "prev", enabled)).toBe(3);
  });
  it("sin foco previo, next va al primero y prev al último", () => {
    expect(nextEnabledIndex(-1, "next", enabled)).toBe(0);
    expect(nextEnabledIndex(-1, "prev", enabled)).toBe(3);
  });
  it("Home y End van a los extremos", () => {
    expect(nextEnabledIndex(2, "first", enabled)).toBe(0);
    expect(nextEnabledIndex(0, "last", enabled)).toBe(3);
  });
  it("devuelve -1 si no hay ninguno habilitado", () => {
    expect(nextEnabledIndex(-1, "next", [])).toBe(-1);
  });
});

describe("initialMenuFocus", () => {
  it("prefiere el índice pedido si está habilitado", () => {
    expect(initialMenuFocus([0, 1, 2], 2)).toBe(2);
  });
  it("cae al primero habilitado si el preferido no existe o no hay preferido", () => {
    expect(initialMenuFocus([1, 3], 0)).toBe(1);
    expect(initialMenuFocus([1, 3])).toBe(1);
  });
  it("devuelve -1 sin habilitados", () => {
    expect(initialMenuFocus([])).toBe(-1);
  });
});

describe("motor único de listas (S13)", () => {
  it("navKeyOf: cada eje con sus flechas; Home/End en todos", () => {
    expect(
      ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].map((k) => navKeyOf(k, "vertical"))
    ).toEqual(["next", "prev", undefined, undefined, "first", "last"]);
    expect(navKeyOf("ArrowRight", "horizontal")).toBe("next");
    expect(navKeyOf("ArrowDown", "horizontal")).toBeUndefined();
    expect(navKeyOf("ArrowLeft", "both")).toBe("prev");
    expect(navKeyOf("ArrowDown", "both")).toBe("next");
    expect(navKeyOf("PageDown", "both")).toBeUndefined();
    expect(navKeyOf("toString", "both")).toBeUndefined();
  });

  it("enabledIndexes: los índices que no están deshabilitados, en orden", () => {
    expect(enabledIndexes(4)).toEqual([0, 1, 2, 3]);
    expect(enabledIndexes(4, (i) => i % 2 === 1)).toEqual([0, 2]);
    expect(enabledIndexes(0)).toEqual([]);
  });

  it("nextEnabledIndex `position`: desde uno deshabilitado sigue por su lugar; si no, igual que `edge`", () => {
    const enabled = [0, 2, 3];
    expect(nextEnabledIndex(1, "next", enabled, "position")).toBe(2);
    expect(nextEnabledIndex(1, "prev", enabled, "position")).toBe(0);
    expect(nextEnabledIndex(1, "next", enabled)).toBe(0);
    expect(nextEnabledIndex(3, "next", enabled, "position")).toBe(0);
    expect(nextEnabledIndex(-1, "prev", enabled, "position")).toBe(3);
  });

  it("findTypeaheadMatch: una letra desde el siguiente, varias desde el actual, repetidas según la opción", () => {
    const texts = ["Abrir", "Anclar", "Borrar", "Aa"];
    const textOf = (i: number) => texts[i]!;
    expect(findTypeaheadMatch(4, textOf, 0, "a")).toBe(1);
    expect(findTypeaheadMatch(4, textOf, 0, "ab")).toBe(0);
    expect(findTypeaheadMatch(4, textOf, 0, "aa")).toBe(3);
    expect(findTypeaheadMatch(4, textOf, 0, "aa", { cycleRepeated: true })).toBe(1);
    expect(findTypeaheadMatch(4, textOf, 0, "a", { isDisabled: (i) => i === 1 })).toBe(3);
    expect(findTypeaheadMatch(0, textOf, 0, "a")).toBe(-1);
  });

  it("isTypeaheadKey: un carácter visible; ni el espacio ni las teclas con nombre", () => {
    expect(isTypeaheadKey("a")).toBe(true);
    expect(isTypeaheadKey(" ")).toBe(false);
    expect(isTypeaheadKey("Enter")).toBe(false);
  });
});
