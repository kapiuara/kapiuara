import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./tableTypes";

type Row = { id: string; name: string; note?: string };
const rows: Row[] = [
  { id: "a", name: "Ana", note: "Con detalle" },
  { id: "b", name: "Bruno" }
];
const columns: KapiTableColumn<Row>[] = [{ key: "name", label: "Nombre" }];

describe("KapiTable isRowExpandable", () => {
  it("only the rows that expand carry the button, and the others keep the column", () => {
    const { container, getAllByRole } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        renderSubComponent={(r) => r.note}
        isRowExpandable={(r) => r.note !== undefined}
      />
    );
    expect(getAllByRole("button", { name: /Expandir|Ver/i })).toHaveLength(1);
    expect(container.querySelectorAll("tbody td.kapi-expandcol")).toHaveLength(2);
  });

  it("a row that does not expand stays closed even if its id is in `expandedIds`", () => {
    const { container } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        renderSubComponent={() => "Detalle"}
        isRowExpandable={(r) => r.id === "a"}
        expandedIds={["a", "b"]}
      />
    );
    expect(container.querySelectorAll(".kapi-subrow")).toHaveLength(1);
  });

  it("without the prop every row expands", () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} renderSubComponent={() => "Detalle"} />
    );
    expect(container.querySelectorAll(".kapi-expandcol__btn")).toHaveLength(2);
  });
});

describe("KapiTable flex", () => {
  const share = (flex: boolean[]) =>
    renderKapi(
      <KapiTable
        rows={rows}
        columns={flex.map((f, i) => ({ key: `c${i}`, label: "N", flex: f, render: (r: Row) => r.name }))}
      />
    )
      .container.querySelector("table")!
      .style.getPropertyValue("--kapi-table-flex");

  it("several `flex` columns share the leftover; one keeps it all", () => {
    // Written too: a table inside another one would inherit the share of the outer table.
    expect(share([true, false])).toBe("100%");
    expect(share([false, false])).toBe("");
    expect(share([true, true, false])).toBe("50%");
  });
});
