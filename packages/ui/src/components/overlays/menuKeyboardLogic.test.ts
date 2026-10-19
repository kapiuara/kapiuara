import { describe, expect, it } from "vitest";
import { initialMenuFocus, menuKeyIntent, nextEnabledIndex } from "./menuKeyboardLogic";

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
