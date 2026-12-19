import { describe, expect, it } from "vitest";
import {
  applyColumnFilters,
  cleanColumnItems,
  moveColumnItem,
  type KapiColumnFilter,
  type KapiColumnPickerColumn
} from "./columnFilterLogic";

const columns: KapiColumnPickerColumn[] = [
  { key: "nombre", label: "Nombre", type: "text" },
  { key: "nota", label: "Nota", type: "number" },
  { key: "alta", label: "Alta", type: "date" },
  { key: "anio", label: "Año", type: "options", options: [] }
];
const rows = [
  { id: 1, nombre: "Ana Pérez", nota: 7, alta: "2026-03-01", anio: 2026 },
  { id: 2, nombre: "PEREZ", nota: "4", alta: new Date(2026, 4, 10, 23, 30), anio: 2027 },
  { id: 3, nombre: "  ", nota: 0, alta: "2025-12-31T10:00:00", anio: [2025, 2027] },
  { id: 4, nombre: null, nota: null, alta: null, anio: null }
];
const ids = (key: string, filter?: KapiColumnFilter) =>
  applyColumnFilters(rows, [{ key, filter }], columns).map((r) => r.id);
const all = [1, 2, 3, 4];

describe("applyColumnFilters", () => {
  it("texto: contiene y es igual ignoran mayúsculas, acentos y espacios de los extremos", () => {
    expect(ids("nombre", { op: "contains", value: "pérez" })).toEqual([1, 2]);
    expect(ids("nombre", { op: "equals", value: " perez " })).toEqual([2]);
  });

  it("texto: distinto de, empieza con y termina con; «distinto» deja pasar las filas sin dato", () => {
    expect(ids("nombre", { op: "notEquals", value: "pérez" })).toEqual([1, 3, 4]);
    expect(ids("nombre", { op: "startsWith", value: "ána" })).toEqual([1]);
    expect(ids("nombre", { op: "endsWith", value: "PEREZ" })).toEqual([1, 2]);
    expect(ids("nombre", { op: "notEquals", value: "" })).toEqual(all);
  });

  it("número y fecha: vacío deja las filas sin dato, y el 0 es un dato", () => {
    expect(ids("nota", { op: "empty" })).toEqual([4]);
    expect(ids("alta", { op: "empty" })).toEqual([4]);
  });

  it("número: distinto de deja pasar las filas sin dato, y sin número no filtra", () => {
    expect(ids("nota", { not: 4 })).toEqual([1, 3, 4]);
    expect(ids("nota", { not: 0 })).toEqual([1, 2, 4]);
    expect(ids("nota", { not: undefined })).toEqual(all);
  });

  it("un operador que no existe no filtra", () => {
    expect(ids("nombre", { op: "otro", value: "ana" } as unknown as KapiColumnFilter)).toEqual(all);
    expect(ids("nombre", { op: "toString", value: "ana" } as unknown as KapiColumnFilter)).toEqual(all);
  });

  it("texto: vacío deja las filas sin dato", () => {
    expect(ids("nombre", { op: "empty" })).toEqual([3, 4]);
  });

  it("número: los extremos entran, cada uno es opcional y sin dato no pasa (no cuenta como 0)", () => {
    expect(ids("nota", { from: 4, to: 7 })).toEqual([1, 2]);
    expect(ids("nota", { to: 4 })).toEqual([2, 3]);
    expect(ids("nota", { from: 0 })).toEqual([1, 2, 3]);
  });

  it("fecha: los dos días entran, con texto, con hora o con Date", () => {
    expect(ids("alta", { from: "2025-12-31", to: "2026-03-01" })).toEqual([1, 3]);
    expect(ids("alta", { from: "2026-05-10", to: "2026-05-10" })).toEqual([2]);
  });

  it("opciones: alcanza con una, también cuando la fila tiene varias", () => {
    expect(ids("anio", { values: ["2027"] })).toEqual([2, 3]);
    expect(ids("anio", { values: ["2025", "2026"] })).toEqual([1, 3]);
  });

  it("un filtro vacío, de otro tipo o de una columna que no existe no filtra", () => {
    expect(ids("nombre")).toEqual(all);
    expect(ids("nombre", { op: "contains", value: " " })).toEqual(all);
    expect(ids("nota", {})).toEqual(all);
    expect(ids("anio", { values: [] })).toEqual(all);
    expect(ids("nota", { values: ["7"] })).toEqual(all);
    expect(ids("vieja", { op: "empty" })).toEqual(all);
  });

  it("varios filtros se suman", () => {
    const value = [
      { key: "nombre", filter: { op: "contains" as const, value: "perez" } },
      { key: "nota", filter: { from: 5 } }
    ];
    expect(applyColumnFilters(rows, value, columns).map((r) => r.id)).toEqual([1]);
  });
});

it("mueve una columna y limpia las repetidas o que no existen", () => {
  const items = [{ key: "nombre" }, { key: "nota" }, { key: "alta" }];
  expect(moveColumnItem(items, "nombre", 2).map((i) => i.key)).toEqual(["nota", "alta", "nombre"]);
  expect(moveColumnItem(items, "alta", 0).map((i) => i.key)).toEqual(["alta", "nombre", "nota"]);
  expect(cleanColumnItems([...items, { key: "nota" }, { key: "x" }], columns)).toEqual(items);
});
