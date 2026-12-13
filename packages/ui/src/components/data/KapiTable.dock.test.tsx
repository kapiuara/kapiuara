import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterBar } from "../inputs/KapiFilterBar";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./tableTypes";

type Row = { id: string; name: string };
const COLUMNS: KapiTableColumn<Row>[] = [
  { key: "id", label: "Legajo", hideable: false },
  { key: "name", label: "Nombre" }
];
const ROWS: Row[] = [{ id: "1", name: "Ada" }];

const columnsButton = () => screen.getByRole("button", { name: /Columnas/ });
const hostOf = (el: HTMLElement) => el.closest(".kapi-filterbar__tools");
const shellOf = (el: HTMLElement) => el.closest(".kapi-table-shell");

describe("KapiTable · tools docked in the filter bar above", () => {
  it("draws its tools at the end of the filter bar row, not in a lone row of its own", async () => {
    const { container } = renderKapi(
      <div>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
        <KapiTable
          columns={COLUMNS}
          rows={ROWS}
          columnToggle
          toolbar={<button type="button">Exportar</button>}
        />
      </div>
    );
    expect(hostOf(columnsButton())).not.toBeNull();
    expect(hostOf(screen.getByRole("button", { name: "Exportar" }))).not.toBeNull();
    expect(container.querySelector(".kapi-table-shell .kapi-tabletools")).toBeNull();
    expect(container.querySelector(".kapi-tabletools--docked")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("with its own filter the table keeps its toolbar (the search and the tools stay together)", () => {
    renderKapi(
      <div>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
        <KapiTable columns={COLUMNS} rows={ROWS} columnToggle filterable />
      </div>
    );
    expect(hostOf(columnsButton())).toBeNull();
    expect(shellOf(columnsButton())).not.toBeNull();
  });

  it("dockTools={false} keeps the tools above the table", () => {
    renderKapi(
      <div>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
        <KapiTable columns={COLUMNS} rows={ROWS} columnToggle dockTools={false} />
      </div>
    );
    expect(hostOf(columnsButton())).toBeNull();
    expect(document.querySelector(".kapi-filterbar__tools")).toBeEmptyDOMElement();
  });

  it("without a filter bar right before it the toolbar is the same as always", () => {
    renderKapi(
      <div>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
        <p>Entre medio</p>
        <KapiTable columns={COLUMNS} rows={ROWS} columnToggle />
      </div>
    );
    expect(shellOf(columnsButton())?.querySelector(".kapi-tabletools")).not.toBeNull();
    expect(hostOf(columnsButton())).toBeNull();
  });

  /* Prender varias columnas no obliga a reabrir el panel: queda abierto mientras se tildan y se
     cierra con Escape, con un clic afuera o con su botón. Docked y suelto, que son dos árboles. */
  const MANY: KapiTableColumn<Row>[] = [
    ...COLUMNS,
    { key: "city" as keyof Row & string, label: "Ciudad" },
    { key: "age" as keyof Row & string, label: "Edad" }
  ];
  const dialog = () => screen.queryByRole("dialog", { name: "Columnas" });
  for (const docked of [true, false]) {
    it(`the Columnas panel stays open while toggling several columns (${docked ? "docked" : "own row"})`, async () => {
      const { user } = renderKapi(
        <div>
          {docked && <KapiFilterBar search={<input aria-label="Buscar" />} />}
          <KapiTable
            columns={MANY}
            rows={ROWS}
            columnToggle
            defaultColumnVisibility={{ city: false, age: false }}
          />
        </div>
      );
      await user.click(columnsButton());
      for (const name of ["Ciudad", "Edad", "Nombre"]) {
        await user.click(within(dialog()!).getByRole("option", { name }));
        expect(dialog()).toBeInTheDocument();
      }
      expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
        "Legajo",
        "Ciudad",
        "Edad"
      ]);
      // Escape cierra y devuelve el foco al botón.
      await user.keyboard("{Escape}");
      expect(dialog()).not.toBeInTheDocument();
      expect(columnsButton()).toHaveFocus();
      // Un clic afuera (el fondo del panel) cierra.
      await user.click(columnsButton());
      await user.click(document.querySelector<HTMLElement>(".kapi-dropdown__backdrop")!);
      expect(dialog()).not.toBeInTheDocument();
      // Su botón también.
      await user.click(columnsButton());
      expect(dialog()).toBeInTheDocument();
      await user.click(columnsButton());
      expect(dialog()).not.toBeInTheDocument();
    });
  }
});
