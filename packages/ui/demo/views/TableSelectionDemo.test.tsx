import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderKapi } from "../../src/test/renderKapi";
import { TableSelectionDemo } from "./TableSelectionDemo";

// Recorre la selección por condición clic a clic: un flujo roto del demo pone `pnpm check` en rojo.
describe("TableSelectionDemo", () => {
  it("elegir una condición en la cabecera tilda las filas que la cumplen", async () => {
    const { user } = renderKapi(<TableSelectionDemo />);
    expect(screen.getByText("0 seleccionadas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seleccionar por condición" }));
    await user.click(screen.getByRole("menuitem", { name: /^Derecho \(\d+\)$/ }));
    expect(screen.getByText("3 seleccionadas")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno Silva" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Pérez" })).not.toBeChecked();
    // Elegir otra condición reemplaza lo tildado, no lo suma.
    await user.click(screen.getByRole("button", { name: "Seleccionar por condición" }));
    await user.click(screen.getByRole("menuitem", { name: /^Primer año \(\d+\)$/ }));
    expect(screen.getByText("3 seleccionadas")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana Pérez" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno Silva" })).not.toBeChecked();
  });

  it("una condición sin coincidencias aparece deshabilitada", async () => {
    const { user } = renderKapi(<TableSelectionDemo />);
    await user.click(screen.getByRole("button", { name: "Seleccionar por condición" }));
    expect(screen.getByRole("menuitem", { name: "Sexto año (0)" })).toHaveAttribute("aria-disabled", "true");
  });
});
