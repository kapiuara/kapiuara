import { describe, expect, it } from "vitest";
import { selectKeyAction, type SelectKeyState } from "./selectKeyLogic";

const closed: SelectKeyState = { open: false, searchable: true, multiple: false, query: "", valueCount: 0 };
const opened: SelectKeyState = { ...closed, open: true };
const key = (k: string, mods: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean } = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods
});

describe("selectKeyAction", () => {
  it("flechas: cerrado abre (abajo en la elegida, arriba en la última); abierto mueve", () => {
    expect(selectKeyAction(key("ArrowDown"), closed)).toEqual({
      intent: { type: "open", edge: "selected" },
      prevent: true
    });
    expect(selectKeyAction(key("ArrowUp"), closed)).toEqual({
      intent: { type: "open", edge: "last" },
      prevent: true
    });
    expect(selectKeyAction(key("ArrowDown"), opened)).toEqual({
      intent: { type: "move", to: "next" },
      prevent: true
    });
    expect(selectKeyAction(key("ArrowUp"), opened)).toEqual({
      intent: { type: "move", to: "prev" },
      prevent: true
    });
  });

  it("Inicio y Fin solo actúan con el menú abierto", () => {
    expect(selectKeyAction(key("Home"), closed)).toBeNull();
    expect(selectKeyAction(key("Home"), opened)).toEqual({
      intent: { type: "move", to: "first" },
      prevent: true
    });
    expect(selectKeyAction(key("End"), opened)).toEqual({
      intent: { type: "move", to: "last" },
      prevent: true
    });
  });

  it("Enter elige abierto; cerrado abre solo sin búsqueda (en el buscador deja pasar el submit)", () => {
    expect(selectKeyAction(key("Enter"), opened)).toEqual({ intent: { type: "choose" }, prevent: true });
    expect(selectKeyAction(key("Enter"), closed)).toBeNull();
    expect(selectKeyAction(key("Enter"), { ...closed, searchable: false })).toEqual({
      intent: { type: "open", edge: "selected" },
      prevent: true
    });
  });

  it("espacio abre o elige sin búsqueda; en el buscador es un carácter más", () => {
    expect(selectKeyAction(key(" "), opened)).toBeNull();
    expect(selectKeyAction(key(" "), { ...closed, searchable: false })).toEqual({
      intent: { type: "open", edge: "selected" },
      prevent: true
    });
    expect(selectKeyAction(key(" "), { ...opened, searchable: false })).toEqual({
      intent: { type: "choose" },
      prevent: true
    });
  });

  it("Escape cierra sin propagarse (no cierra el modal de afuera); Tab cierra sin frenar el foco", () => {
    expect(selectKeyAction(key("Escape"), opened)).toEqual({
      intent: { type: "close" },
      prevent: true,
      stop: true
    });
    expect(selectKeyAction(key("Escape"), closed)).toBeNull();
    expect(selectKeyAction(key("Tab"), opened)).toEqual({ intent: { type: "close" }, prevent: false });
    expect(selectKeyAction(key("Tab"), closed)).toBeNull();
  });

  it("Backspace / Delete con búsqueda vacía limpian un select simple con clearable y valor", () => {
    const single: SelectKeyState = { ...closed, clearable: true, valueCount: 1 };
    for (const k of ["Backspace", "Delete"]) {
      expect(selectKeyAction(key(k), single)).toEqual({ intent: { type: "clear" }, prevent: true });
      expect(selectKeyAction(key(k), { ...single, open: true })).toEqual({
        intent: { type: "clear" },
        prevent: true
      });
      expect(selectKeyAction(key(k), { ...single, query: "a" })).toBeNull();
      expect(selectKeyAction(key(k), { ...single, valueCount: 0 })).toBeNull();
      expect(selectKeyAction(key(k), { ...single, clearable: false })).toBeNull();
    }
  });

  it("Backspace con búsqueda vacía quita el último chip, solo en múltiple con valores", () => {
    const multi = { ...closed, multiple: true, valueCount: 2 };
    expect(selectKeyAction(key("Backspace"), multi)).toEqual({
      intent: { type: "removeLast" },
      prevent: true
    });
    expect(selectKeyAction(key("Backspace"), { ...multi, query: "a" })).toBeNull();
    expect(selectKeyAction(key("Backspace"), { ...multi, valueCount: 0 })).toBeNull();
    expect(selectKeyAction(key("Backspace"), { ...closed, valueCount: 1 })).toBeNull();
  });

  it("typeahead: una letra sin modificadores, solo sin búsqueda", () => {
    const plain = { ...closed, searchable: false };
    expect(selectKeyAction(key("m"), plain)).toEqual({
      intent: { type: "typeahead", key: "m" },
      prevent: true
    });
    expect(selectKeyAction(key("m", { ctrlKey: true }), plain)).toBeNull();
    expect(selectKeyAction(key("m", { metaKey: true }), plain)).toBeNull();
    expect(selectKeyAction(key("m", { altKey: true }), plain)).toBeNull();
    expect(selectKeyAction(key("F2"), plain)).toBeNull();
    expect(selectKeyAction(key("m"), closed)).toBeNull();
  });
});
