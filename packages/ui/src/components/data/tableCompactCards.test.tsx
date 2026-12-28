import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./tableTypes";

type Row = { id: string; fecha: string; total: number | null; nota: string | null };
const ROWS: Row[] = [
  { id: "4757", fecha: "27/12/2026", total: 0, nota: null },
  { id: "4758", fecha: "28/12/2026", total: null, nota: "Ajuste" }
];
const COLUMNS: KapiTableColumn<Row>[] = [
  { key: "id", label: "Número" },
  { key: "fecha", label: "Fecha" },
  { key: "total", label: "Total", render: (r) => (r.total === null ? "—" : String(r.total)) },
  { key: "nota", label: "Nota" }
];
const cell = (row: number, column: string) =>
  screen.getAllByRole("row")[row + 1]!.querySelector<HTMLElement>(`[data-col="${column}"]`)!;

describe.each([
  ["KapiTable", KapiTable],
  ["KapiDataTable", KapiDataTable]
] as const)("%s: cards by column", (_, Table) => {
  it("compact: first column is the title and empty data is marked, zero is not empty", () => {
    const { container } = renderKapi(
      <Table<Row> keyField="id" columns={COLUMNS} rows={ROWS} mobileCards="compact" />
    );
    expect(container.querySelector(".kapi-table-shell")).toHaveClass(
      "kapi-table-shell--cards",
      "kapi-table-shell--cards-compact"
    );
    expect(cell(0, "id")).toHaveClass("kapi-cardhead");
    expect(cell(0, "total")).not.toHaveClass("is-empty");
    expect(cell(1, "total")).toHaveClass("is-empty");
    expect(cell(0, "nota")).toHaveClass("is-empty");
    expect(cell(1, "nota")).not.toHaveClass("is-empty");
  });

  it("`mobileCards` alone stays as it was", () => {
    const { container } = renderKapi(<Table<Row> keyField="id" columns={COLUMNS} rows={ROWS} mobileCards />);
    expect(container.querySelector(".kapi-table-shell--cards-compact")).toBeNull();
    expect(container.querySelector(".kapi-cardhead")).toBeNull();
  });

  it("each column says where it goes in the card, and in what order", () => {
    renderKapi(
      <Table<Row>
        keyField="id"
        mobileCards
        rows={ROWS}
        columns={[
          { key: "id", label: "Número", card: "hidden" },
          { key: "fecha", label: "Fecha", card: "title" },
          { key: "total", label: "Total", card: "half", cardOrder: -1 },
          { key: "nota", label: "Nota", card: "full" }
        ]}
      />
    );
    expect(cell(0, "id")).toHaveClass("is-card-hidden");
    expect(cell(0, "id")).not.toHaveClass("kapi-cardhead");
    expect(cell(0, "fecha")).toHaveClass("kapi-cardhead");
    expect(cell(0, "total")).toHaveClass("is-card-half");
    expect(cell(0, "total").style.getPropertyValue("--kapi-card-order")).toBe("-1");
    expect(cell(0, "nota")).toHaveClass("is-card-full");
  });

  it("the title column wins over the first one, also with an expander", () => {
    if (Table === KapiDataTable) return;
    renderKapi(
      <KapiTable<Row>
        keyField="id"
        mobileCards
        rows={ROWS}
        renderSubComponent={() => "detalle"}
        columns={[COLUMNS[0]!, { key: "fecha", label: "Fecha", card: "title" }]}
      />
    );
    const row = screen.getAllByRole("row")[1]!;
    expect(row.querySelectorAll(".kapi-cardhead")).toHaveLength(1);
    expect(within(row).getByText("27/12/2026").closest("td")).toHaveClass("kapi-cardhead");
  });
});
