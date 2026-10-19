import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyTable } from "./CapyTable";

type Row = { id: number; name: string; city: string };
const rows: Row[] = [
  { id: 1, name: "Bruno", city: "Salto" },
  { id: 2, name: "Ana", city: "Paysandú" },
  { id: 3, name: "Carla", city: "Rivera" }
];
const columns = [
  { key: "name" as const, label: "Nombre", sortable: true },
  { key: "city" as const, label: "Ciudad" }
];

/** Nombres en el orden en que aparecen las filas del cuerpo. */
const bodyNames = () =>
  within(screen.getAllByRole("rowgroup")[1]!)
    .getAllByRole("row")
    .map(
      (r) =>
        within(r)
          .getAllByRole("cell")
          .find((c) => /Ana|Bruno|Carla/.test(c.textContent ?? ""))?.textContent
    );

describe("CapyTable orden (DOM)", () => {
  it("el header ordenable alterna aria-sort none → ascending → descending → none", async () => {
    const { user } = renderSuave(<CapyTable columns={columns} rows={rows} />);
    const th = screen.getByRole("columnheader", { name: /Nombre/ });
    const sortButton = within(th).getByRole("button");
    expect(th).toHaveAttribute("aria-sort", "none");
    expect(bodyNames()).toEqual(["Bruno", "Ana", "Carla"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "ascending");
    expect(bodyNames()).toEqual(["Ana", "Bruno", "Carla"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "descending");
    expect(bodyNames()).toEqual(["Carla", "Bruno", "Ana"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "none");
  });

  it("las columnas no ordenables no llevan aria-sort ni botón", () => {
    renderSuave(<CapyTable columns={columns} rows={rows} />);
    const th = screen.getByRole("columnheader", { name: "Ciudad" });
    expect(th).not.toHaveAttribute("aria-sort");
    expect(within(th).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("CapyTable selección (DOM)", () => {
  it("tildar filas reporta los ids y el 'seleccionar todo' queda indeterminado", async () => {
    const onSelectionChange = vi.fn();
    const { user } = renderSuave(
      <CapyTable columns={columns} rows={rows} selectable onSelectionChange={onSelectionChange} />
    );
    const rowBoxes = screen.getAllByRole("checkbox", { name: "Seleccionar fila" });
    const all = screen.getByRole("checkbox", { name: "Seleccionar todo" }) as HTMLInputElement;
    expect(rowBoxes).toHaveLength(3);

    await user.click(rowBoxes[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith([1]);
    expect(rowBoxes[0]).toBeChecked();
    expect(all.indeterminate).toBe(true);
    expect(all).not.toBeChecked();

    await user.click(rowBoxes[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(all.indeterminate).toBe(false);
  });

  it("'seleccionar todo' tilda y destilda todas las filas", async () => {
    const onSelectionChange = vi.fn();
    const { user } = renderSuave(
      <CapyTable columns={columns} rows={rows} selectable onSelectionChange={onSelectionChange} />
    );
    const all = screen.getByRole("checkbox", { name: "Seleccionar todo" });
    await user.click(all);
    expect(onSelectionChange).toHaveBeenLastCalledWith([1, 2, 3]);
    expect(all).toBeChecked();
    screen.getAllByRole("checkbox", { name: "Seleccionar fila" }).forEach((cb) => expect(cb).toBeChecked());
    await user.click(all);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("Espacio sobre el checkbox de fila también selecciona", async () => {
    const onSelectionChange = vi.fn();
    const { user } = renderSuave(
      <CapyTable columns={columns} rows={rows} selectable onSelectionChange={onSelectionChange} />
    );
    screen.getAllByRole("checkbox", { name: "Seleccionar fila" })[1]!.focus();
    await user.keyboard(" ");
    expect(onSelectionChange).toHaveBeenLastCalledWith([2]);
  });

  // Gap para el batch de a11y: todos los checkboxes de fila se llaman igual ("Seleccionar fila");
  // un lector no distingue cuál es cuál fuera de la grilla.
  it.todo("el checkbox de cada fila incluye un identificador de la fila en su nombre accesible");

  it("con orden y selección no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<CapyTable columns={columns} rows={rows} selectable />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
