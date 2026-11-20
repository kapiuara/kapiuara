import { describe, expect, it } from "vitest";
import { layoutFooterRow, rowColSpans } from "./tableSpanLogic";

type Row = { kind: "section" | "line" };
const col = (key: string, extra: Record<string, unknown> = {}) => ({ key, label: key, ...extra });

describe("rowColSpans · cuántas columnas ocupa cada celda de una fila", () => {
  it("sin `colSpan` en ninguna columna, todas ocupan una", () => {
    expect(rowColSpans([col("a"), col("b"), col("c")], { kind: "line" } as Row)).toEqual([1, 1, 1]);
  });

  it("una celda que se expande tapa a las siguientes (0 = no se dibuja)", () => {
    const columns = [col("a", { colSpan: (r: Row) => (r.kind === "section" ? 3 : 1) }), col("b"), col("c")];
    expect(rowColSpans(columns, { kind: "section" })).toEqual([3, 0, 0]);
    expect(rowColSpans(columns, { kind: "line" })).toEqual([1, 1, 1]);
  });

  it("se acota a las columnas que quedan (la última no tiene a quién tapar)", () => {
    expect(rowColSpans([col("a"), col("b", { colSpan: () => 9 })], { kind: "line" })).toEqual([1, 1]);
  });

  it("no pisa una columna fijada: la fija conserva su celda y el span corta antes", () => {
    const columns = [col("a", { colSpan: () => 4 }), col("b"), col("c", { sticky: true }), col("d")];
    expect(rowColSpans(columns, { kind: "line" })).toEqual([2, 0, 1, 1]);
  });

  it("una columna fijada no se expande", () => {
    const columns = [col("a", { sticky: true, colSpan: () => 2 }), col("b")];
    expect(rowColSpans(columns, { kind: "line" })).toEqual([1, 1]);
  });

  it("ignora lo que no es un entero mayor a 1 (0, negativo, NaN, undefined)", () => {
    for (const bad of [0, -2, Number.NaN, undefined, 1]) {
      const columns = [col("a", { colSpan: () => bad }), col("b")];
      expect(rowColSpans(columns, { kind: "line" })).toEqual([1, 1]);
    }
  });

  it("trunca un número decimal hacia abajo", () => {
    expect(rowColSpans([col("a", { colSpan: () => 2.9 }), col("b"), col("c")], { kind: "line" })).toEqual([
      2, 0, 1
    ]);
  });
});

describe("layoutFooterRow · dónde cae cada celda del pie", () => {
  const keys = ["a", "b", "c", "d"];

  it("sin `column`, las celdas siguen una a otra desde la izquierda y el resto se rellena", () => {
    expect(layoutFooterRow([{ content: "x" }, { content: "y" }], keys)).toEqual([
      { start: 0, span: 1, cell: { content: "x" } },
      { start: 1, span: 1, cell: { content: "y" } },
      { start: 2, span: 2, cell: null }
    ]);
  });

  it("`colSpan` ocupa varias columnas", () => {
    const slots = layoutFooterRow([{ content: "Total", colSpan: 3 }, { content: "10" }], keys);
    expect(slots.map((s) => [s.start, s.span, s.cell?.content ?? null])).toEqual([
      [0, 3, "Total"],
      [3, 1, "10"]
    ]);
  });

  it("`column` ancla la celda a esa columna y rellena el hueco anterior", () => {
    const slots = layoutFooterRow([{ content: "10", column: "c" }], keys);
    expect(slots.map((s) => [s.start, s.span, s.cell?.content ?? null])).toEqual([
      [0, 2, null],
      [2, 1, "10"],
      [3, 1, null]
    ]);
  });

  it("una celda anclada a una columna oculta se omite: sigue valiendo el posicionamiento del resto", () => {
    const slots = layoutFooterRow([{ content: "x", column: "zzz" }, { content: "y" }], keys);
    expect(slots.map((s) => [s.start, s.span, s.cell?.content ?? null])).toEqual([
      [0, 1, "y"],
      [1, 3, null]
    ]);
  });

  it("no se superpone: una celda que apunta antes del cursor empieza en el cursor", () => {
    const slots = layoutFooterRow(
      [
        { content: "x", colSpan: 2 },
        { content: "y", column: "a" }
      ],
      keys
    );
    expect(slots.map((s) => [s.start, s.span, s.cell?.content ?? null])).toEqual([
      [0, 2, "x"],
      [2, 1, "y"],
      [3, 1, null]
    ]);
  });

  it("el span se acota a las columnas que hay y lo que sobra se descarta", () => {
    const slots = layoutFooterRow([{ content: "x", colSpan: 99 }, { content: "no entra" }], keys);
    expect(slots).toEqual([{ start: 0, span: 4, cell: { content: "x", colSpan: 99 } }]);
  });

  it("una fila sin celdas es un solo relleno", () => {
    expect(layoutFooterRow([], keys)).toEqual([{ start: 0, span: 4, cell: null }]);
  });

  it("sin columnas visibles no hay nada que dibujar", () => {
    expect(layoutFooterRow([{ content: "x" }], [])).toEqual([]);
  });
});
