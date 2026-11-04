import { describe, expect, it } from "vitest";
import {
  checklistBulkState,
  checklistItemText,
  filterChecklistItems,
  orderedChecklistValue,
  setChecklistItems
} from "./checklistLogic";

const items = [
  { id: "exp", label: "Expediente" },
  { id: "nom", label: "Nombre" },
  { id: "cre", label: "Creación", disabled: true },
  { id: "ico", label: null, text: "Ícono de estado" }
];

describe("checklistItemText", () => {
  it("usa `text` si está y si no la etiqueta cuando es texto", () => {
    expect(checklistItemText(items[3]!)).toBe("Ícono de estado");
    expect(checklistItemText(items[0]!)).toBe("Expediente");
    expect(checklistItemText({ id: "x", label: 3 })).toBe("3");
    expect(checklistItemText({ id: "x", label: null })).toBe("");
  });
});

describe("filterChecklistItems", () => {
  it("filtra sin distinguir mayúsculas ni acentos y conserva el orden", () => {
    expect(filterChecklistItems(items, "CREAC").map((i) => i.id)).toEqual(["cre"]);
    expect(filterChecklistItems(items, "icono").map((i) => i.id)).toEqual(["ico"]);
    expect(filterChecklistItems(items, "e").map((i) => i.id)).toEqual(["exp", "nom", "cre", "ico"]);
  });

  it("una consulta vacía o de espacios devuelve todo", () => {
    expect(filterChecklistItems(items, "  ")).toHaveLength(4);
  });
});

describe("orderedChecklistValue", () => {
  it("emite los ids en el orden de los ítems y descarta los que no existen", () => {
    expect(orderedChecklistValue(items, new Set(["ico", "exp", "zzz"]))).toEqual(["exp", "ico"]);
  });
});

describe("setChecklistItems", () => {
  it("marca o desmarca los ids dados salvo los deshabilitados, que quedan como estaban", () => {
    expect(setChecklistItems(items, new Set(["cre"]), ["exp", "cre", "nom"], false)).toEqual(
      new Set(["cre"])
    );
    expect(setChecklistItems(items, new Set(), ["exp", "cre"], true)).toEqual(new Set(["exp"]));
  });
});

describe("checklistBulkState", () => {
  it("mira solo los ítems habilitados que se ven", () => {
    expect(checklistBulkState(items, new Set())).toBe("none");
    expect(checklistBulkState(items, new Set(["exp"]))).toBe("some");
    expect(checklistBulkState(items, new Set(["exp", "nom", "ico"]))).toBe("all");
    expect(checklistBulkState([items[2]!], new Set())).toBe("none");
  });
});
