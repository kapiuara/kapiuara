import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";
import type { KapiTableFilterState } from "./tableLogic";

// S7 (api-estable-2): paginación del lado del cliente. La tabla filtra, ordena y DESPUÉS corta la
// página; acota la página si las filas se achican y vuelve a la 1 cuando cambia el filtro.

type Row = { id: number; name: string };
const NAMES = ["Hugo", "Ana", "Fede", "Carla", "Gala", "Bruno", "Dora", "Eva"];
const rows: Row[] = NAMES.map((name, i) => ({ id: i + 1, name }));
const columns = [{ key: "name" as const, label: "Nombre", sortable: true }];

const bodyNames = () =>
  within(screen.getAllByRole("rowgroup")[1]!)
    .getAllByRole("row")
    .map((r) => r.textContent ?? "");

describe("KapiTable paginación cliente (DOM)", () => {
  it("muestra solo la página y avanza con el pie", async () => {
    const onPageChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ mode: "client", defaultPageSize: 3, onPageChange }}
      />
    );
    expect(bodyNames()).toEqual(["Hugo", "Ana", "Fede"]);
    expect(screen.getByText(/1–3 de 8/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(bodyNames()).toEqual(["Carla", "Gala", "Bruno"]);
    await user.click(screen.getByRole("button", { name: "Última página" }));
    expect(bodyNames()).toEqual(["Dora", "Eva"]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("ordena todas las filas y después corta (no ordena solo la página)", async () => {
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ mode: "client", defaultPageSize: 3, defaultPage: 2 }}
      />
    );
    expect(bodyNames()).toEqual(["Carla", "Gala", "Bruno"]);
    await user.click(within(screen.getByRole("columnheader", { name: /Nombre/ })).getByRole("button"));
    expect(bodyNames()).toEqual(["Dora", "Eva", "Fede"]);
    await user.click(screen.getByRole("button", { name: "Primera página" }));
    expect(bodyNames()).toEqual(["Ana", "Bruno", "Carla"]);
  });

  it("acota la página cuando las filas se achican y avisa la efectiva", () => {
    const onPageChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ mode: "client", defaultPageSize: 3, defaultPage: 3, onPageChange }}
      />
    );
    expect(bodyNames()).toEqual(["Dora", "Eva"]);
    rerender(
      <KapiTable
        columns={columns}
        rows={rows.slice(0, 4)}
        pagination={{ mode: "client", defaultPageSize: 3, defaultPage: 3, onPageChange }}
      />
    );
    expect(bodyNames()).toEqual(["Carla"]);
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });

  it("vuelve a la página 1 cuando cambia el filtro", async () => {
    const onPageChange = vi.fn();
    const Owner = () => {
      const [filter, setFilter] = useState<KapiTableFilterState>({ text: "", column: null });
      return (
        <>
          <button type="button" onClick={() => setFilter({ text: "a", column: null })}>
            Filtrar
          </button>
          <KapiTable
            columns={columns}
            rows={rows}
            filter={filter}
            onFilterChange={setFilter}
            pagination={{ mode: "client", defaultPageSize: 2, defaultPage: 2, onPageChange }}
          />
        </>
      );
    };
    const { user } = renderKapi(<Owner />);
    expect(bodyNames()).toEqual(["Fede", "Carla"]);
    await user.click(screen.getByRole("button", { name: "Filtrar" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(bodyNames()).toEqual(["Ana", "Carla"]);
  });

  it("página controlada: muestra la de `page` y pide el cambio con onPageChange", async () => {
    const onPageChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ mode: "client", pageSize: 3, page: 2, onPageChange }}
      />
    );
    expect(bodyNames()).toEqual(["Carla", "Gala", "Bruno"]);
    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    expect(bodyNames()).toEqual(["Carla", "Gala", "Bruno"]);
  });

  it("con pageSizeOptions cambia el tamaño y vuelve a la página 1", async () => {
    const onPageSizeChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{
          mode: "client",
          defaultPageSize: 3,
          defaultPage: 2,
          pageSizeOptions: [3, 5],
          onPageSizeChange
        }}
      />
    );
    await user.click(screen.getByRole("combobox", { name: "Filas por página" }));
    await user.click(screen.getByRole("option", { name: "5" }));
    expect(onPageSizeChange).toHaveBeenLastCalledWith(5);
    expect(bodyNames()).toEqual(["Hugo", "Ana", "Fede", "Carla", "Gala"]);
  });

  it("«Seleccionar todo» marca la página visible, como en el modo servidor", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        onSelectedIdsChange={onSelectedIdsChange}
        pagination={{ mode: "client", defaultPageSize: 3 }}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1, 2, 3]);
  });

  it("modo servidor sin cambios: no corta las filas que llegan", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ page: 1, pageSize: 3, total: 30, onPageChange: () => {} }}
      />
    );
    expect(bodyNames()).toHaveLength(8);
    expect(screen.getByText(/1–3 de 30/)).toBeInTheDocument();
  });
});
