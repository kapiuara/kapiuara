import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiDataTable } from "./KapiDataTable";
import type { KapiTableColumn } from "./KapiTable";

type Row = { id: number; name: string; age: number };
const rows: Row[] = [
  { id: 1, name: "Carla", age: 41 },
  { id: 2, name: "Ana", age: 29 },
  { id: 3, name: "Beto", age: 35 }
];
const columns: KapiTableColumn<Row>[] = [
  { key: "name", label: "Nombre", sortable: true },
  { key: "age", label: "Edad", align: "end" }
];

const bodyNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((tr) => within(tr).getAllByRole("cell")[0]?.textContent);

describe("KapiDataTable", () => {
  it("muestra encabezados y filas sin violaciones de axe", async () => {
    const { container } = renderKapi(<KapiDataTable rows={rows} columns={columns} />);
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toBeInTheDocument();
    expect(bodyNames()).toEqual(["Carla", "Ana", "Beto"]);
    expect(screen.getByRole("cell", { name: "41" })).toHaveAttribute("data-label", "Edad");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("ordena con el encabezado: ascendente, descendente y sin orden", async () => {
    const onSortChange = vi.fn();
    const { user } = renderKapi(<KapiDataTable rows={rows} columns={columns} onSortChange={onSortChange} />);
    const header = screen.getByRole("columnheader", { name: /Nombre/ });
    expect(header).toHaveAttribute("aria-sort", "none");
    await user.click(screen.getByRole("button", { name: "Nombre" }));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(bodyNames()).toEqual(["Ana", "Beto", "Carla"]);
    await user.click(screen.getByRole("button", { name: "Nombre" }));
    expect(bodyNames()).toEqual(["Carla", "Beto", "Ana"]);
    await user.click(screen.getByRole("button", { name: "Nombre" }));
    expect(bodyNames()).toEqual(["Carla", "Ana", "Beto"]);
    expect(onSortChange.mock.calls).toEqual([
      [{ key: "name", direction: "asc" }],
      [{ key: "name", direction: "desc" }],
      [null]
    ]);
  });

  it("con orden controlado y manualSort no reordena, pero avisa el cambio", async () => {
    const onSortChange = vi.fn();
    const { user } = renderKapi(
      <KapiDataTable
        rows={rows}
        columns={columns}
        sort={{ key: "name", direction: "asc" }}
        manualSort
        onSortChange={onSortChange}
      />
    );
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toHaveAttribute("aria-sort", "ascending");
    expect(bodyNames()).toEqual(["Carla", "Ana", "Beto"]);
    await user.click(screen.getByRole("button", { name: "Nombre" }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", direction: "desc" });
    expect(bodyNames()).toEqual(["Carla", "Ana", "Beto"]);
  });

  it("la carga se anuncia: aria-busy en la tabla y el texto de carga en un status", () => {
    const { container, rerender } = renderKapi(<KapiDataTable rows={rows} columns={columns} />);
    const shell = () => container.querySelector(".kapi-table-shell");
    expect(shell()).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<KapiDataTable rows={rows} columns={columns} loading />);
    expect(shell()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando");
  });

  it("striped={false} deja todas las filas iguales; por defecto cebra", () => {
    const { container, rerender } = renderKapi(<KapiDataTable rows={rows} columns={columns} />);
    expect(container.querySelector("table")).not.toHaveClass("kapi-table2--plain");
    rerender(<KapiDataTable rows={rows} columns={columns} striped={false} />);
    expect(container.querySelector("table")).toHaveClass("kapi-table2--plain");
  });

  it("en carga muestra filas de esqueleto, o el spinner con el mensaje si loadingRows es 0", () => {
    const { container, rerender } = renderKapi(<KapiDataTable rows={rows} columns={columns} loading />);
    expect(container.querySelectorAll(".kapi-table-skrow")).toHaveLength(5);
    expect(screen.queryByText("Carla")).not.toBeInTheDocument();
    rerender(<KapiDataTable rows={rows} columns={columns} loading loadingRows={0} />);
    expect(screen.getByText("Cargando…")).toBeInTheDocument();
  });

  it("sin filas muestra el mensaje vacío por defecto, uno propio o nada con null", () => {
    const { container, rerender } = renderKapi(<KapiDataTable rows={[]} columns={columns} />);
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    rerender(<KapiDataTable rows={[]} columns={columns} emptyMessage="Nada todavía" />);
    expect(screen.getByText("Nada todavía")).toBeInTheDocument();
    rerender(<KapiDataTable rows={[]} columns={columns} emptyMessage={null} />);
    expect(container.querySelector(".kapi-table-state")?.textContent).toBe("");
  });

  it("copia la celda copyable y avisa con onCopy", async () => {
    const onCopy = vi.fn();
    const { user } = renderKapi(
      <KapiDataTable
        rows={rows.slice(0, 1)}
        columns={[{ key: "name", label: "Nombre", copyable: true }]}
        onCopy={onCopy}
      />
    );
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    expect(onCopy).toHaveBeenCalledWith("Carla");
  });

  it("dibuja la columna de acciones con el contenido de cada fila", () => {
    renderKapi(
      <KapiDataTable
        rows={rows}
        columns={columns}
        actions={(r) => <button type="button">Ver {r.name}</button>}
      />
    );
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver Ana" })).toBeInTheDocument();
  });

  it("toma los textos del locale de la tabla y la prop labels gana", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ table: { empty: "Vacío" } }}>
        <KapiDataTable rows={[]} columns={columns} />
      </KapiLocaleProvider>
    );
    expect(screen.getByText("Vacío")).toBeInTheDocument();
    rerender(
      <KapiLocaleProvider labels={{ table: { empty: "Vacío" } }}>
        <KapiDataTable rows={[]} columns={columns} labels={{ empty: "Sin datos" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
  });

  it("pasa className, style, id y ref a la caja raíz", () => {
    const ref = { current: null as HTMLDivElement | null };
    const { container } = renderKapi(
      <KapiDataTable
        rows={rows}
        columns={columns}
        className="extra"
        id="t1"
        style={{ width: 300 }}
        ref={ref}
        card
        mobileCards
      />
    );
    const root = container.querySelector("#t1");
    expect(root).toBe(ref.current);
    expect(root).toHaveClass(
      "kapi-table-shell",
      "kapi-table-shell--card",
      "kapi-table-shell--cards",
      "extra"
    );
    expect(root).toHaveStyle({ width: "300px" });
  });
});

describe("KapiDataTable: alineación lógica de columnas", () => {
  const cellOf = (name: string) => screen.getByRole("cell", { name });

  it("LTR sin cambios: align end alinea al fin (a la derecha)", () => {
    renderKapi(<KapiDataTable rows={rows} columns={columns} />);
    expect(cellOf("41")).toHaveClass("is-align-end");
    expect(cellOf("41").style.textAlign).toBe("end");
    expect(screen.getByRole("columnheader", { name: /Edad/ })).toHaveClass("is-align-end");
  });

  it("start/end: las alineaciones lógicas", () => {
    const logical: KapiTableColumn<Row>[] = [
      { key: "name", label: "Nombre", align: "start" },
      { key: "age", label: "Edad", align: "end" }
    ];
    renderKapi(<KapiDataTable rows={rows} columns={logical} />);
    expect(cellOf("Carla")).toHaveClass("is-align-start");
    expect(cellOf("Carla").style.textAlign).toBe("start");
    expect(cellOf("41")).toHaveClass("is-align-end");
  });
});
