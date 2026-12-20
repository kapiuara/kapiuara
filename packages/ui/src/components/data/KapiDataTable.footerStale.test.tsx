import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";

type Row = { id: string; name: string; amount: number };
const rows: Row[] = [
  { id: "1", name: "Ana", amount: 10 },
  { id: "2", name: "Beto", amount: 5 }
];
const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "amount" as const, label: "Importe", align: "end" as const }
];

describe("KapiDataTable: pie de totales y filas viejas", () => {
  it("`footer` dibuja un tfoot con la etiqueta como cabecera de fila y el total bajo su columna", async () => {
    const { container } = renderKapi(
      <KapiDataTable
        columns={columns}
        rows={rows}
        footer={[
          [
            { content: "Total", header: true },
            { content: "15", column: "amount" }
          ]
        ]}
      />
    );
    const tfoot = container.querySelector("tfoot");
    expect(tfoot).not.toBeNull();
    expect(within(tfoot as HTMLElement).getByRole("rowheader", { name: "Total" })).toBeInTheDocument();
    expect(within(tfoot as HTMLElement).getByRole("cell", { name: "15" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`footer` como función recibe las filas ordenadas que se muestran", () => {
    renderKapi(
      <KapiDataTable
        columns={columns}
        rows={rows}
        footer={(shown) => [[{ content: `Filas ${shown.length}` }]]}
      />
    );
    expect(screen.getByText("Filas 2")).toBeInTheDocument();
  });

  it("mientras carga no dibuja el pie", () => {
    const { container } = renderKapi(
      <KapiDataTable columns={columns} rows={rows} loading footer={[[{ content: "Total" }]]} />
    );
    expect(container.querySelector("tfoot")).toBeNull();
  });

  it("`stale` atenúa las filas que están a la vista y avisa `aria-busy` sin cambiarlas", () => {
    const { container } = renderKapi(<KapiDataTable columns={columns} rows={rows} stale />);
    const root = container.querySelector(".kapi-table-shell");
    expect(root).toHaveClass("kapi-table-shell--stale");
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("cell", { name: "Ana" })).toBeInTheDocument();
  });
});
