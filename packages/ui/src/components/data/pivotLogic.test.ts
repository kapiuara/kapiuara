import { describe, expect, it } from "vitest";
import {
  cleanPivotValue,
  pivotData,
  pivotFieldValues,
  placePivotField,
  removePivotField,
  visiblePivotRows,
  type KapiPivotValue
} from "./pivotLogic";

const DATA = [
  { sede: "Norte", anio: 2025, tipo: "Regular", cantidad: 3, bajas: 1 },
  { sede: "Norte", anio: 2026, tipo: "Libre", cantidad: 2, bajas: 0 },
  { sede: "Centro", anio: 2025, tipo: "Regular", cantidad: 5, bajas: 2 },
  { sede: "Norte", anio: 2025, tipo: "Libre", cantidad: "1", bajas: 1 }
];
const dimensions = ["sede", "anio", "tipo"].map((key) => ({ key, label: key }));
const measures = ["cantidad", "bajas"].map((key) => ({ key, label: key }));
const value = (v: Partial<KapiPivotValue>): KapiPivotValue => ({
  rows: [],
  columns: [],
  measures: ["cantidad"],
  filters: {},
  ...v
});
const run = (v: Partial<KapiPivotValue>, data: readonly object[] = DATA) => {
  const r = pivotData(data, { dimensions, measures, value: value(v) });
  return { ...r, table: r.rows.map((row) => [row.level, row.label, ...r.getValues(row)]) };
};

describe("pivotData", () => {
  it("suma la medida en cada cruce de fila y columna, con el total", () => {
    const r = run({ rows: ["sede"], columns: ["anio"] });
    expect(r.columns.map((c) => c.path)).toEqual([["2025"], ["2026"]]);
    expect(r.table).toEqual([
      [0, "Centro", 5, 0],
      [0, "Norte", 4, 2]
    ]);
    expect(r.totals).toEqual([9, 2]);
  });

  it("con varias dimensiones en filas, el padre lleva el subtotal y los hijos van debajo", () => {
    expect(run({ rows: ["sede", "tipo"] }).table).toEqual([
      [0, "Centro", 5],
      [1, "Regular", 5],
      [0, "Norte", 6],
      [1, "Libre", 3],
      [1, "Regular", 3]
    ]);
  });

  it("el encabezado agrupa por nivel y abarca una columna por medida", () => {
    const r = run({ rows: ["sede"], columns: ["anio", "tipo"], measures: ["cantidad", "bajas"] });
    expect(r.headers.map((level) => level.map((h) => [h.label, h.span]))).toEqual([
      [
        ["2025", 4],
        ["2026", 2]
      ],
      [
        ["Libre", 2],
        ["Regular", 2],
        ["Libre", 2]
      ]
    ]);
    expect(r.columns.map((c) => [...c.path, c.measure]).slice(0, 2)).toEqual([
      ["2025", "Libre", "cantidad"],
      ["2025", "Libre", "bajas"]
    ]);
    expect(r.table[1]).toEqual([0, "Norte", 1, 1, 3, 1, 2, 0]);
  });

  it("filtra por los valores elegidos; una lista vacía no filtra", () => {
    expect(run({ rows: ["sede"], filters: { tipo: ["Libre"], anio: [] } }).table).toEqual([[0, "Norte", 3]]);
  });

  it("null, undefined y el texto vacío son el mismo grupo, va al final y se puede filtrar con ''", () => {
    const data = [
      { sede: null, cantidad: 1 },
      { cantidad: 2 },
      { sede: "", cantidad: 4 },
      { sede: "Z", cantidad: 8 }
    ];
    expect(run({ rows: ["sede"] }, data).table).toEqual([
      [0, "Z", 8],
      [0, "Sin dato", 7]
    ]);
    expect(run({ rows: ["sede"], filters: { sede: [""] } }, data).totals).toEqual([7]);
  });

  it("ordena los números en orden natural", () => {
    const data = [10, 9, 2].map((sede) => ({ sede, cantidad: 1 }));
    expect(run({ rows: ["sede"] }, data).rows.map((r) => r.label)).toEqual(["2", "9", "10"]);
  });

  it("lo que no es número suma cero", () => {
    expect(run({}, [{ cantidad: "x" }, { cantidad: null }, { cantidad: 2 }]).totals).toEqual([2]);
  });

  it("una clave que ya no existe se ignora en todas las zonas", () => {
    const viejo = { rows: ["sede", "ya-no"], columns: ["tampoco"], measures: ["cantidad", "nada"] };
    const r = run({ ...viejo, filters: { vieja: ["x"] } });
    expect(r.totals).toEqual([11]);
    expect(r.table).toHaveLength(2);
  });

  it("sin datos o sin medidas no hay columnas ni se rompe", () => {
    expect(run({ rows: ["sede"], columns: ["anio"] }, [])).toMatchObject({
      columns: [],
      rows: [],
      totals: []
    });
    expect(run({ rows: ["sede"], columns: ["anio"], measures: [] })).toMatchObject({
      columns: [],
      headers: []
    });
  });

  it("50.000 datos con miles de grupos: los subtotales cierran con el total", () => {
    const data = Array.from({ length: 50_000 }, (_, i) => ({
      sede: i % 5000,
      anio: i % 7,
      tipo: i % 3,
      cantidad: 1
    }));
    const r = run({ rows: ["sede", "tipo"], columns: ["anio"] }, data);
    const top = r.rows.filter((row) => row.level === 0);
    expect(top).toHaveLength(5000);
    const sum = top.flatMap(r.getValues).reduce((a, b) => a + b, 0);
    expect(sum).toBe(50_000);
    expect(r.totals.reduce((a, b) => a + b, 0)).toBe(50_000);
  });
});

describe("filas a la vista", () => {
  it("una fila cerrada esconde a todos sus descendientes, aunque un hijo siga abierto", () => {
    const { rows } = run({ rows: ["sede", "anio", "tipo"] });
    const norte = rows.find((r) => r.label === "Norte")!;
    const hijo = rows.find((r) => r.level === 1 && r.path[0] === "Norte")!;
    const labels = (open: string[]) => visiblePivotRows(rows, (id) => open.includes(id)).map((r) => r.label);
    expect(labels([])).toEqual(["Centro", "Norte"]);
    expect(labels([hijo.id])).toEqual(["Centro", "Norte"]);
    expect(labels([norte.id])).toEqual(["Centro", "Norte", "2025", "2026"]);
    expect(labels([norte.id, hijo.id])).toEqual(["Centro", "Norte", "2025", "Libre", "Regular", "2026"]);
  });
});

describe("mover campos", () => {
  const base = value({ rows: ["sede", "tipo"], columns: ["anio"], filters: { sede: ["Norte"] } });

  it("reordena dentro de la zona", () => {
    expect(placePivotField(base, "tipo", "rows", 0, "rows").rows).toEqual(["tipo", "sede"]);
  });

  it("pasa de una zona a otra, en el lugar pedido", () => {
    const next = placePivotField(base, "sede", "columns", 0, "rows");
    expect(next.rows).toEqual(["tipo"]);
    expect(next.columns).toEqual(["sede", "anio"]);
  });

  it("al agregar en columnas algo que estaba en filas, deja las filas", () => {
    expect(placePivotField(base, "tipo", "columns")).toMatchObject({
      rows: ["sede"],
      columns: ["anio", "tipo"]
    });
  });

  it("agregar a filtros no lo saca de filas y conserva lo elegido", () => {
    const next = placePivotField(base, "sede", "filters");
    expect(next.rows).toEqual(["sede", "tipo"]);
    expect(next.filters).toEqual({ sede: ["Norte"] });
    expect(placePivotField(base, "tipo", "filters").filters).toEqual({ sede: ["Norte"], tipo: [] });
  });

  it("quitar un filtro saca la clave entera", () => {
    expect(removePivotField(base, "sede", "filters").filters).toEqual({});
  });

  it("limpia repetidos y una dimensión en filas y columnas queda en filas", () => {
    const sucio = value({ rows: ["sede", "sede"], columns: ["sede", "anio"] });
    expect(cleanPivotValue(sucio, dimensions, measures)).toMatchObject({ rows: ["sede"], columns: ["anio"] });
  });
});

it("los valores de una dimensión salen sin repetir y en orden, con el vacío al final", () => {
  const data = [{ a: "b" }, { a: null }, { a: "a" }, { a: "b" }];
  expect(pivotFieldValues(data, "a", "Sin dato", "es")).toEqual([
    { id: "a", label: "a" },
    { id: "b", label: "b" },
    { id: "", label: "Sin dato" }
  ]);
});
