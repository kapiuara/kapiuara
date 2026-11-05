import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";

type Row = { id: number; name: string; city: string };
const rows: Row[] = [
  { id: 1, name: "Bruno", city: "Salto" },
  { id: 2, name: "Ana", city: "Paysandú" }
];
const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "city" as const, label: "Ciudad" }
];

const bodyRow = (name: string) => screen.getByRole("cell", { name }).closest("tr")!;

describe("KapiTable onRowClick", () => {
  it("un clic en una celda llama a onRowClick con la fila", async () => {
    const onRowClick = vi.fn();
    const { user, container } = renderKapi(
      <KapiTable columns={columns} rows={rows} onRowClick={onRowClick} />
    );
    await user.click(screen.getByRole("cell", { name: "Ana" }));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]?.[0]).toEqual(rows[1]);
    expect(bodyRow("Ana")).toHaveClass("is-clickable");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("no dispara desde el checkbox, el expansor, acciones, enlaces ni el menú ⋯", async () => {
    const onRowClick = vi.fn();
    const onAction = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={[
          ...columns,
          { key: "link", label: "Enlace", render: (r: Row) => <a href={`#${r.id}`}>Ver {r.name}</a> }
        ]}
        rows={rows}
        selectable
        renderSubComponent={(r) => <p>Detalle de {r.name}</p>}
        actions={() => (
          <button type="button" onClick={onAction}>
            Editar
          </button>
        )}
        rowMenu={() => [{ label: "Borrar", onClick: () => undefined }]}
        onRowClick={onRowClick}
      />
    );
    const row = bodyRow("Bruno");
    await user.click(within(row).getByRole("checkbox"));
    await user.click(within(row).getAllByRole("button", { name: /expandir/i })[0]!);
    await user.click(within(row).getByRole("button", { name: "Editar" }));
    await user.click(within(row).getByRole("link"));
    await user.click(within(row).getByRole("button", { name: /más acciones/i }));
    expect(onRowClick).not.toHaveBeenCalled();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("la fila es enfocable y Enter la abre; Enter dentro de un botón de la fila no", async () => {
    const onRowClick = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        actions={() => <button type="button">Editar</button>}
        onRowClick={onRowClick}
      />
    );
    const row = bodyRow("Bruno");
    expect(row).toHaveAttribute("tabindex", "0");
    row.focus();
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]?.[0]).toEqual(rows[0]);
    within(row).getByRole("button", { name: "Editar" }).focus();
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("sin onRowClick la fila no es enfocable ni lleva la clase clickeable", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} />);
    expect(bodyRow("Bruno")).not.toHaveAttribute("tabindex");
    expect(bodyRow("Bruno")).not.toHaveClass("is-clickable");
  });

  it("con onRowClick, el clic abre y la selección queda en el checkbox (rowSelect no compite)", async () => {
    const onRowClick = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        rowSelect
        onSelectedIdsChange={onSelectedIdsChange}
        onRowClick={onRowClick}
      />
    );
    await user.click(screen.getByRole("cell", { name: "Bruno" }));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
    await user.click(within(bodyRow("Bruno")).getByRole("checkbox"));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1]);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("sin onRowClick, rowSelect sigue alternando la selección con un clic en la fila", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        rowSelect
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByRole("cell", { name: "Ana" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([2]);
    expect(bodyRow("Ana")).toHaveClass("is-rowsel");
  });

  it("dispara también en modo tarjeta (mobileCards) y en modo virtual", async () => {
    const onRowClick = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiTable columns={columns} rows={rows} mobileCards onRowClick={onRowClick} />
    );
    await user.click(screen.getByRole("cell", { name: "Bruno" }));
    unmount();
    const virtual = renderKapi(<KapiTable columns={columns} rows={rows} virtual onRowClick={onRowClick} />);
    await virtual.user.click(screen.getByRole("cell", { name: "Ana" }));
    expect(onRowClick.mock.calls.map((c) => c[0])).toEqual([rows[0], rows[1]]);
  });
});

describe("KapiTable getRowProps", () => {
  it("une la clase, suma data-* y estilos, y conserva el alto de la fila virtual", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        virtual
        rowHeight={40}
        selectable
        selectedIds={[1]}
        getRowProps={(r, index) => ({
          className: r.id === 1 ? "is-late" : undefined,
          "data-index": index,
          style: { color: "red", height: 99 }
        })}
      />
    );
    const row = bodyRow("Bruno");
    expect(row).toHaveClass("is-selected");
    expect(row).toHaveClass("is-late");
    expect(row).toHaveAttribute("data-index", "0");
    expect(bodyRow("Ana")).toHaveAttribute("data-index", "1");
    expect(row.style.color).toBe("red");
    expect(row.style.height).toBe("40px");
  });

  it("el handler del consumidor corre antes; con preventDefault se saltea onRowClick", async () => {
    const calls: string[] = [];
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        onRowClick={(r) => calls.push(`open ${r.name}`)}
        getRowProps={(r) => ({
          onClick: (e) => {
            calls.push(`consumer ${r.name}`);
            if (r.id === 2) e.preventDefault();
          }
        })}
      />
    );
    await user.click(screen.getByRole("cell", { name: "Bruno" }));
    await user.click(screen.getByRole("cell", { name: "Ana" }));
    expect(calls).toEqual(["consumer Bruno", "open Bruno", "consumer Ana"]);
  });
});

describe("KapiDataTable onRowClick y getRowProps", () => {
  it("clic y Enter abren la fila; los controles de la fila no; getRowProps se aplica", async () => {
    const onRowClick = vi.fn();
    const { user, container } = renderKapi(
      <KapiDataTable
        columns={columns}
        rows={rows}
        mobileCards
        actions={() => <button type="button">Editar</button>}
        onRowClick={onRowClick}
        getRowProps={(r) => ({ className: "mia", "data-id": r.id })}
      />
    );
    const row = bodyRow("Ana");
    expect(row).toHaveClass("mia");
    expect(row).toHaveClass("is-clickable");
    expect(row).toHaveAttribute("data-id", "2");
    await user.click(screen.getByRole("cell", { name: "Ana" }));
    await user.click(within(row).getByRole("button", { name: "Editar" }));
    row.focus();
    await user.keyboard("{Enter}");
    expect(onRowClick.mock.calls.map((c) => c[0])).toEqual([rows[1], rows[1]]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin onRowClick las filas no son enfocables", () => {
    renderKapi(<KapiDataTable columns={columns} rows={rows} />);
    expect(bodyRow("Ana")).not.toHaveAttribute("tabindex");
  });
});
