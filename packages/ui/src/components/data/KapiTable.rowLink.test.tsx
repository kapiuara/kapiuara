import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";
import { KapiMenuButton } from "../overlays/KapiMenuButton";

type Row = { id: number; name: string; city: string };
const rows: Row[] = [
  { id: 1, name: "Bruno", city: "Salto" },
  { id: 2, name: "Ana", city: "Paysandú" }
];
const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "city" as const, label: "Ciudad" }
];
const hrefOf = (r: Row) => `#/personas/${r.id}`;
const bodyRow = (text: string) => screen.getByText(text).closest("tr")!;

describe("KapiTable getRowHref", () => {
  it("la primera columna lleva un enlace de verdad a la ficha; las demás no", async () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} getRowHref={hrefOf} />);
    const link = screen.getByRole("link", { name: "Ana" });
    expect(link).toHaveAttribute("href", "#/personas/2");
    expect(link).toHaveClass("kapi-rowlink");
    expect(within(bodyRow("Ana")).getAllByRole("link")).toHaveLength(1);
    expect(bodyRow("Ana")).toHaveClass("is-linked");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`linkColumn` elige la columna del enlace", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} getRowHref={hrefOf} linkColumn="city" />);
    expect(screen.getByRole("link", { name: "Salto" })).toHaveAttribute("href", "#/personas/1");
    expect(screen.queryByRole("link", { name: "Bruno" })).toBeNull();
  });

  it("una fila sin href (undefined) no lleva enlace", () => {
    renderKapi(
      <KapiTable columns={columns} rows={rows} getRowHref={(r) => (r.id === 1 ? undefined : hrefOf(r))} />
    );
    expect(screen.queryByRole("link", { name: "Bruno" })).toBeNull();
    expect(bodyRow("Bruno")).not.toHaveClass("is-linked");
  });

  it("un clic izquierdo pasa por onRowNavigate con preventDefault (router de SPA)", async () => {
    const onRowNavigate = vi.fn();
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} getRowHref={hrefOf} onRowNavigate={onRowNavigate} />
    );
    await user.click(screen.getByRole("link", { name: "Ana" }));
    expect(onRowNavigate).toHaveBeenCalledTimes(1);
    expect(onRowNavigate.mock.calls[0]?.[0]).toBe("#/personas/2");
    expect((onRowNavigate.mock.calls[0]?.[1] as MouseEvent).defaultPrevented).toBe(true);
  });

  it("Ctrl, Cmd o el botón del medio quedan para el navegador: ni handler ni preventDefault", () => {
    const onRowNavigate = vi.fn();
    renderKapi(<KapiTable columns={columns} rows={rows} getRowHref={hrefOf} onRowNavigate={onRowNavigate} />);
    const link = screen.getByRole("link", { name: "Ana" });
    expect(fireEvent.click(link, { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(fireEvent.click(link, { button: 1 })).toBe(true);
    expect(onRowNavigate).not.toHaveBeenCalled();
  });

  it("un clic en otra celda de la fila también navega (por el enlace)", async () => {
    const onRowNavigate = vi.fn();
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} getRowHref={hrefOf} onRowNavigate={onRowNavigate} />
    );
    await user.click(screen.getByText("Paysandú"));
    expect(onRowNavigate).toHaveBeenCalledTimes(1);
    expect(onRowNavigate.mock.calls[0]?.[0]).toBe("#/personas/2");
  });

  it("con onRowClick, el clic en la fila es de onRowClick (el enlace sigue en su celda)", async () => {
    const onRowClick = vi.fn();
    const onRowNavigate = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        getRowHref={hrefOf}
        onRowNavigate={onRowNavigate}
        onRowClick={onRowClick}
      />
    );
    await user.click(screen.getByText("Paysandú"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowNavigate).not.toHaveBeenCalled();
    await user.click(screen.getByRole("link", { name: "Ana" }));
    expect(onRowNavigate).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("arrastrar para seleccionar texto (el puntero se mueve) no navega ni abre la fila", () => {
    const onRowClick = vi.fn();
    const onRowNavigate = vi.fn();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        getRowHref={hrefOf}
        onRowNavigate={onRowNavigate}
        onRowClick={onRowClick}
      />
    );
    const cell = screen.getByText("Paysandú");
    fireEvent.mouseDown(cell, { clientX: 10, clientY: 10 });
    fireEvent.click(cell, { clientX: 60, clientY: 12 });
    expect(onRowClick).not.toHaveBeenCalled();
    // Un temblor de un par de px sigue siendo un clic.
    fireEvent.mouseDown(cell, { clientX: 10, clientY: 10 });
    fireEvent.click(cell, { clientX: 12, clientY: 11 });
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });
});

describe("KapiTable menú de fila", () => {
  it("un clic en un ítem del menú ⋯ (portaleado) no abre la fila", async () => {
    const onRowClick = vi.fn();
    const onDelete = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        rowMenu={() => [{ label: "Borrar", onClick: onDelete }]}
        onRowClick={onRowClick}
      />
    );
    await user.click(within(bodyRow("Ana")).getByRole("button", { name: /más acciones/i }));
    await user.click(screen.getByRole("menuitem", { name: "Borrar" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("un menú portaleado dentro de `actions` (KapiMenuButton) tampoco abre la fila", async () => {
    const onRowClick = vi.fn();
    const onArchive = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        actions={() => (
          <KapiMenuButton label="Opciones" items={[{ label: "Archivar", onClick: onArchive }]} />
        )}
        onRowClick={onRowClick}
      />
    );
    await user.click(within(bodyRow("Ana")).getByRole("button", { name: "Opciones" }));
    const item = screen.getByRole("menuitem", { name: "Archivar" });
    expect(bodyRow("Ana").contains(item)).toBe(false);
    await user.click(item);
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("sin ítems para la fila no dibuja el botón ⋯", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        rowMenu={(r) => (r.id === 1 ? [] : [{ label: "Borrar", onClick: () => undefined }])}
      />
    );
    expect(within(bodyRow("Bruno")).queryByRole("button", { name: /más acciones/i })).toBeNull();
    expect(within(bodyRow("Ana")).getByRole("button", { name: /más acciones/i })).toBeInTheDocument();
  });
});

describe("KapiTable celdas y tarjetas", () => {
  it("con expansor, la primera celda de datos es la cabecera de la tarjeta (el chevron va a su lado)", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        mobileCards
        renderSubComponent={(r) => <p>Detalle de {r.name}</p>}
      />
    );
    const cells = bodyRow("Ana").querySelectorAll("td");
    expect(cells[0]).toHaveClass("kapi-expandcol");
    expect(cells[1]).toHaveClass("kapi-cardhead");
    expect(cells[2]).not.toHaveClass("kapi-cardhead");
  });

  it("sin expansor no hay cabecera de tarjeta (la tarjeta queda como antes)", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} mobileCards />);
    expect(bodyRow("Ana").querySelector(".kapi-cardhead")).toBeNull();
  });

  it("una columna fija con ancho marca sus celdas para partir líneas (no pisa a la vecina)", () => {
    renderKapi(
      <KapiTable
        columns={[{ key: "name" as const, label: "Nombre", sticky: true, width: 120 }, columns[1]!]}
        rows={rows}
      />
    );
    const cells = bodyRow("Ana").querySelectorAll("td");
    expect(cells[0]).toHaveClass("is-bounded");
    expect(cells[1]).not.toHaveClass("is-bounded");
  });
});

describe("KapiDataTable getRowHref", () => {
  it("comparte el enlace de la fila y onRowNavigate", async () => {
    const onRowNavigate = vi.fn();
    const { user } = renderKapi(
      <KapiDataTable columns={columns} rows={rows} getRowHref={hrefOf} onRowNavigate={onRowNavigate} />
    );
    await user.click(screen.getByRole("link", { name: "Ana" }));
    expect(onRowNavigate).toHaveBeenCalledWith("#/personas/2", expect.anything());
    await user.click(screen.getByText("Salto"));
    expect(onRowNavigate).toHaveBeenLastCalledWith("#/personas/1", expect.anything());
  });
});
