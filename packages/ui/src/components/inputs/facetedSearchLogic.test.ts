import { describe, expect, it } from "vitest";
import {
  facetChipText,
  facetKeyAction,
  facetMenuItems,
  facetOptionName,
  isDateFacet,
  moveActive,
  parseDateRangeValue,
  toDateRangeValue,
  toDateValue,
  type KapiFacet
} from "./facetedSearchLogic";

const noop = () => {};
const estado: KapiFacet = {
  key: "estado",
  label: "Estado",
  kind: "list",
  options: [
    { value: "pend", label: "Pendiente" },
    { value: "apr", label: "Aprobado" },
    { value: "rech", label: "Rechazado" }
  ],
  apply: noop
};
const fecha: KapiFacet = { key: "desde", label: "Fecha desde", kind: "date", apply: noop };
const urgente: KapiFacet = { key: "urgente", label: "Sólo urgentes", kind: "flag", apply: noop };
const facets = [estado, fecha, urgente];

describe("facetMenuItems", () => {
  it("sin texto ni faceta pendiente: todas las facetas", () => {
    expect(facetMenuItems(facets, null, "")).toEqual(facets.map((facet) => ({ type: "facet", facet })));
  });
  it("con texto: primero la búsqueda libre, después las facetas que coinciden (sin tildes ni mayúsculas)", () => {
    expect(facetMenuItems(facets, null, " SOLO ")).toEqual([
      { type: "text", text: "SOLO" },
      { type: "facet", facet: urgente }
    ]);
  });
  it("faceta de lista pendiente: sus opciones filtradas por lo tipeado", () => {
    expect(facetMenuItems(facets, estado, "")).toHaveLength(3);
    expect(facetMenuItems(facets, estado, "ado")).toEqual([
      { type: "option", option: { value: "apr", label: "Aprobado" } },
      { type: "option", option: { value: "rech", label: "Rechazado" } }
    ]);
  });
  it("faceta de fecha pendiente: no hay lista (el valor lo da el date picker)", () => {
    expect(facetMenuItems(facets, fecha, "")).toEqual([]);
  });
  it("faceta de rango pendiente: tampoco hay lista (decide el calendario de rango)", () => {
    expect(facetMenuItems(facets, { ...fecha, kind: "dateRange" }, "")).toEqual([]);
  });
  it("lista sin opciones: vacía", () => {
    expect(facetMenuItems(facets, { ...estado, options: undefined }, "")).toEqual([]);
  });
});

describe("moveActive", () => {
  it("baja y sube con vuelta; desde -1 entra por el extremo", () => {
    expect(moveActive(-1, 3, 1)).toBe(0);
    expect(moveActive(-1, 3, -1)).toBe(2);
    expect(moveActive(2, 3, 1)).toBe(0);
    expect(moveActive(0, 3, -1)).toBe(2);
    expect(moveActive(1, 3, 1)).toBe(2);
  });
  it("sin ítems: -1", () => {
    expect(moveActive(0, 0, 1)).toBe(-1);
  });
});

describe("facetKeyAction", () => {
  const base = { input: "", pending: false, active: -1, open: false, chips: 0 };
  it("flechas navegan", () => {
    expect(facetKeyAction("ArrowDown", base)).toBe("next");
    expect(facetKeyAction("ArrowUp", base)).toBe("prev");
  });
  it("Enter: elige el ítem activo; sin activo y con texto, busca el texto", () => {
    expect(facetKeyAction("Enter", { ...base, open: true, active: 1, input: "x" })).toBe("select");
    expect(facetKeyAction("Enter", { ...base, input: " ana " })).toBe("text");
    expect(facetKeyAction("Enter", { ...base, input: "  " })).toBe(null);
  });
  it("Enter con faceta pendiente y sin activo: no busca texto", () => {
    expect(facetKeyAction("Enter", { ...base, pending: true, input: "apr" })).toBe(null);
  });
  it("Escape: cancela la faceta pendiente; si no, cierra el desplegable", () => {
    expect(facetKeyAction("Escape", { ...base, pending: true, open: true })).toBe("cancel");
    expect(facetKeyAction("Escape", { ...base, open: true })).toBe("close");
    expect(facetKeyAction("Escape", base)).toBe(null);
  });
  it("Backspace con el input vacío: suelta la faceta pendiente, después el último chip", () => {
    expect(facetKeyAction("Backspace", { ...base, pending: true, chips: 2 })).toBe("dropPending");
    expect(facetKeyAction("Backspace", { ...base, chips: 2 })).toBe("removeLast");
    expect(facetKeyAction("Backspace", base)).toBe(null);
    expect(facetKeyAction("Backspace", { ...base, input: "a", chips: 2 })).toBe(null);
  });
  it("otras teclas: nada", () => {
    expect(facetKeyAction("a", base)).toBe(null);
  });
});

describe("toDateValue", () => {
  it("fecha local como yyyy-mm-dd", () => {
    expect(toDateValue(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
    expect(toDateValue(new Date(2026, 11, 31))).toBe("2026-12-31");
  });
});

describe("toDateRangeValue / parseDateRangeValue", () => {
  it("rango local como yyyy-mm-dd/yyyy-mm-dd y vuelta", () => {
    const value = toDateRangeValue(new Date(2026, 2, 1, 22), new Date(2026, 2, 15));
    expect(value).toBe("2026-03-01/2026-03-15");
    expect(parseDateRangeValue(value)).toEqual({ from: "2026-03-01", to: "2026-03-15" });
  });
  it("un valor sin forma de rango: null", () => {
    expect(parseDateRangeValue("2026-03-01")).toBe(null);
    expect(parseDateRangeValue("true")).toBe(null);
  });
});

describe("facetOptionName", () => {
  it("sin count: el label; con count (incluido 0): label, count", () => {
    expect(facetOptionName({ value: "p", label: "Pendiente" })).toBe("Pendiente");
    expect(facetOptionName({ value: "p", label: "Pendiente", count: 4 })).toBe("Pendiente, 4");
    expect(facetOptionName({ value: "p", label: "Pendiente", count: 0 })).toBe("Pendiente, 0");
  });
});

describe("isDateFacet", () => {
  it("fecha y rango se eligen en calendario; lista, flag y nada no", () => {
    expect(isDateFacet(fecha)).toBe(true);
    expect(isDateFacet({ ...fecha, kind: "dateRange" })).toBe(true);
    expect(isDateFacet(estado)).toBe(false);
    expect(isDateFacet(urgente)).toBe(false);
    expect(isDateFacet(null)).toBe(false);
  });
});

describe("facetChipText", () => {
  it("con value dice `label: value`", () => {
    expect(facetChipText({ label: "Carrera", value: "Abogacía" })).toBe("Carrera: Abogacía");
  });
  it("sin value dice sólo el label, como antes", () => {
    expect(facetChipText({ label: "Urgentes" })).toBe("Urgentes");
  });
  it("un value vacío o de puros espacios cuenta como ausente", () => {
    expect(facetChipText({ label: "Carrera", value: "" })).toBe("Carrera");
    expect(facetChipText({ label: "Carrera", value: "  " })).toBe("Carrera");
  });
});
