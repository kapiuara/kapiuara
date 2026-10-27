import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderKapi } from "../../src/test/renderKapi";
import { TableSelectionDemo } from "./TableSelectionDemo";

/** La página tiene dos tablas con las mismas personas: cada flujo se recorre dentro de su tarjeta. */
const card = (title: string): HTMLElement => {
  const section = screen.getByRole("heading", { name: title }).closest("section");
  if (!section) throw new Error(`No hay tarjeta «${title}»`);
  return section;
};

// Recorre la selección clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("TableSelectionDemo", () => {
  it("elegir una condición en la cabecera tilda las filas que la cumplen", async () => {
    const { user } = renderKapi(<TableSelectionDemo />);
    const c = within(card("Tabla con selección"));
    expect(c.getByText("0 seleccionadas")).toBeInTheDocument();
    await user.click(c.getByRole("button", { name: "Seleccionar por condición" }));
    await user.click(screen.getByRole("menuitem", { name: /^Derecho \(\d+\)$/ }));
    expect(c.getByText("3 seleccionadas")).toBeInTheDocument();
    expect(c.getByRole("checkbox", { name: "Seleccionar Bruno Silva" })).toBeChecked();
    expect(c.getByRole("checkbox", { name: "Seleccionar Ana Pérez" })).not.toBeChecked();
    // Elegir otra condición reemplaza lo tildado, no lo suma.
    await user.click(c.getByRole("button", { name: "Seleccionar por condición" }));
    await user.click(screen.getByRole("menuitem", { name: /^Primer año \(\d+\)$/ }));
    expect(c.getByText("3 seleccionadas")).toBeInTheDocument();
    expect(c.getByRole("checkbox", { name: "Seleccionar Ana Pérez" })).toBeChecked();
    expect(c.getByRole("checkbox", { name: "Seleccionar Bruno Silva" })).not.toBeChecked();
  });

  it("una condición sin coincidencias aparece deshabilitada", async () => {
    const { user } = renderKapi(<TableSelectionDemo />);
    await user.click(
      within(card("Tabla con selección")).getByRole("button", { name: "Seleccionar por condición" })
    );
    expect(screen.getByRole("menuitem", { name: "Sexto año (0)" })).toHaveAttribute("aria-disabled", "true");
  });

  it("seleccionar la página ofrece el total; aceptar lo refleja en la barra sin tocar los ids", async () => {
    const { user } = renderKapi(<TableSelectionDemo />);
    const c = within(card("Seleccionar todo el dataset"));
    await user.click(c.getByRole("checkbox", { name: "Seleccionar todo" }));
    expect(c.getByText("5 seleccionadas")).toBeInTheDocument();
    expect(c.getByRole("status")).toHaveTextContent("Seleccionaste las 5 de esta página.");
    await user.click(c.getByRole("button", { name: "Seleccionar las 15 del total" }));
    expect(c.getByText("Todas: 15 seleccionadas")).toBeInTheDocument();
    expect(c.getByRole("status")).toHaveTextContent("Están seleccionadas las 15 del total.");
    // Las cinco filas de la página siguen tildadas: la lista de ids es la misma.
    expect(c.getByRole("checkbox", { name: "Seleccionar todo" })).toBeChecked();
    await user.click(c.getByRole("button", { name: "Deshacer" }));
    expect(c.getByText("5 seleccionadas")).toBeInTheDocument();
  });
});
