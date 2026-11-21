import { describe, expectTypeOf, it } from "vitest";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn, KapiTableFooterCell, KapiTableFooterRow } from "./KapiTable";

type Line = { id: number; account: string; amount: number; section: boolean };

/* Los tipos de `footer` y `colSpan` no corren: los verifica `pnpm typecheck`. */
describe("KapiTable · tipos de footer y colSpan", () => {
  it("`colSpan` de la columna recibe la fila tipada", () => {
    const column: KapiTableColumn<Line> = {
      key: "account",
      label: "Cuenta",
      colSpan: (row) => {
        expectTypeOf(row).toEqualTypeOf<Line>();
        return row.section ? 2 : undefined;
      }
    };
    expectTypeOf(column.colSpan).toEqualTypeOf<((row: Line) => number | undefined) | undefined>();
  });

  it("`footer` como función recibe el contexto con las filas tipadas", () => {
    <KapiTable<Line>
      rows={[]}
      columns={[{ key: "account", label: "Cuenta" }]}
      footer={(context) => {
        expectTypeOf(context.rows).toEqualTypeOf<Line[]>();
        return [[{ content: String(context.rows.length) }]];
      }}
    />;
  });

  it("una celda del pie pide `content` y no acepta un `colSpan` de texto", () => {
    expectTypeOf<KapiTableFooterRow>().toEqualTypeOf<ReadonlyArray<KapiTableFooterCell>>();
    // @ts-expect-error `content` es obligatorio
    const sinContenido: KapiTableFooterCell = { colSpan: 2 };
    // @ts-expect-error `colSpan` es un número
    const spanDeTexto: KapiTableFooterCell = { content: "x", colSpan: "2" };
    void [sinContenido, spanDeTexto];
  });

  it("`align` de una celda del pie usa el vocabulario de la columna", () => {
    const celda: KapiTableFooterCell = { content: "x", align: "end" };
    expectTypeOf(celda.align).toEqualTypeOf<"start" | "center" | "end" | "left" | "right" | undefined>();
    // @ts-expect-error no es una alineación
    const mala: KapiTableFooterCell = { content: "x", align: "middle" };
    void mala;
  });
});
