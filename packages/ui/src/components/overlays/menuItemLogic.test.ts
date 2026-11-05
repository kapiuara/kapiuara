import { createElement } from "react";
import { describe, expect, it } from "vitest";
import type { KapiMenuItem } from "./KapiContextMenu";
import { matchMenuTypeahead, menuItemRole, menuItemText, submenuKeyAction } from "./menuButtonLogic";

const items: KapiMenuItem[] = [
  { label: "Abrir" },
  { sep: true },
  { header: "Más" },
  { label: "Archivar", disabled: true },
  { label: createElement("b", null, "Ícono"), textValue: "Ícono" },
  { label: "Borrar" },
  { label: "Bajar" }
];

describe("menuItemText", () => {
  it("usa el label de texto, o textValue cuando el label es un nodo", () => {
    expect(menuItemText(items[0]!)).toBe("Abrir");
    expect(menuItemText(items[4]!)).toBe("Ícono");
  });
  it("separadores, encabezados y nodos sin textValue no tienen texto", () => {
    expect(menuItemText(items[1]!)).toBe("");
    expect(menuItemText(items[2]!)).toBe("");
    expect(menuItemText({ label: createElement("i") })).toBe("");
  });
});

describe("matchMenuTypeahead", () => {
  it("busca el siguiente accionable que empieza con la consulta, sin acentos ni mayúsculas", () => {
    expect(matchMenuTypeahead(items, 0, "i")).toBe(4);
    expect(matchMenuTypeahead(items, 0, "B")).toBe(5);
  });
  it("saltea deshabilitados y da la vuelta", () => {
    expect(matchMenuTypeahead(items, 0, "a")).toBe(0);
    expect(matchMenuTypeahead(items, 6, "a")).toBe(0);
  });
  it("repetir la letra recorre; varias letras pueden quedarse en el actual", () => {
    expect(matchMenuTypeahead(items, 5, "bb")).toBe(6);
    expect(matchMenuTypeahead(items, 5, "bo")).toBe(5);
  });
  it("-1 sin coincidencia o sin consulta", () => {
    expect(matchMenuTypeahead(items, 0, "z")).toBe(-1);
    expect(matchMenuTypeahead(items, 0, "")).toBe(-1);
  });
});

describe("menuItemRole", () => {
  it("menuitem por defecto; checkbox con checked; radio con type", () => {
    expect(menuItemRole({ label: "A" })).toBe("menuitem");
    expect(menuItemRole({ label: "A", checked: false })).toBe("menuitemcheckbox");
    expect(menuItemRole({ label: "A", type: "checkbox" })).toBe("menuitemcheckbox");
    expect(menuItemRole({ label: "A", type: "radio", checked: true })).toBe("menuitemradio");
  });
});

describe("submenuKeyAction", () => {
  it("ArrowRight abre el submenú del ítem; ArrowLeft vuelve solo dentro de un submenú", () => {
    expect(submenuKeyAction("ArrowRight", { hasSubmenu: true, nested: false })).toBe("open");
    expect(submenuKeyAction("ArrowRight", { hasSubmenu: false, nested: true })).toBeNull();
    expect(submenuKeyAction("ArrowLeft", { hasSubmenu: false, nested: true })).toBe("back");
    expect(submenuKeyAction("ArrowLeft", { hasSubmenu: true, nested: false })).toBeNull();
  });
  it("Escape dentro de un submenú vuelve al padre; en el menú raíz no lo decide esta función", () => {
    expect(submenuKeyAction("Escape", { hasSubmenu: false, nested: true })).toBe("back");
    expect(submenuKeyAction("Escape", { hasSubmenu: false, nested: false })).toBeNull();
  });
});
