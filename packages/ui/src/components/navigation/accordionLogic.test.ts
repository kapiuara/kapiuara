import { describe, expect, it } from "vitest";
import { normalizeOpenIds, toggleOpenId } from "./accordionLogic";

describe("toggleOpenId", () => {
  it("single: abrir reemplaza al abierto", () => {
    expect(toggleOpenId(["a"], "b", true)).toEqual(["b"]);
  });
  it("single: abrir desde vacío", () => {
    expect(toggleOpenId([], "a", true)).toEqual(["a"]);
  });
  it("cerrar el abierto deja vacío (en ambos modos)", () => {
    expect(toggleOpenId(["a"], "a", true)).toEqual([]);
    expect(toggleOpenId(["a"], "a", false)).toEqual([]);
  });
  it("multi: abrir suma y cerrar quita sólo ése", () => {
    expect(toggleOpenId(["a"], "b", false)).toEqual(["a", "b"]);
    expect(toggleOpenId(["a", "b", "c"], "b", false)).toEqual(["a", "c"]);
  });
  it("no muta la entrada", () => {
    const open = ["a"];
    toggleOpenId(open, "b", false);
    expect(open).toEqual(["a"]);
  });
});

describe("normalizeOpenIds", () => {
  it("single: sólo el primero", () => {
    expect(normalizeOpenIds(["a", "b"], true)).toEqual(["a"]);
  });
  it("multi: quita duplicados conservando el orden", () => {
    expect(normalizeOpenIds(["a", "b", "a"], false)).toEqual(["a", "b"]);
  });
  it("vacío", () => {
    expect(normalizeOpenIds([], true)).toEqual([]);
  });
});
