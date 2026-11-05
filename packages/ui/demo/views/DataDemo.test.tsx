import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../src/test/renderKapi";
import { DataDemo } from "./DataDemo";

// La pestaña "Virtualizada + editable" combina virtualización, selección e inputs en celda. Lo que
// hay que proteger es el valor del input: con `virtual` la fila se desmonta al salir del rango
// visible, así que si el estado viviera en la fila se perdería. Vive en la pantalla, indexado por id.
// Va aparte de la pestaña "Virtualizada", que mide renders y quedaría contaminada por el tipeo.
const openVirtual = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("tab", { name: "Virtualizada + editable" }));
};

describe("DataDemo · tabla virtual con inputs", () => {
  it("virtualiza: dibuja un puñado de filas, no las 5.000", async () => {
    const { user } = renderKapi(<DataDemo />);
    await openVirtual(user);
    const notes = screen.getAllByLabelText(/^Nota de /);
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.length).toBeLessThan(100);
  });

  it("es seleccionable y editable a la vez", async () => {
    const { user } = renderKapi(<DataDemo />);
    await openVirtual(user);
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/^Nota de /).length).toBeGreaterThan(0);
  });

  it("el valor del input sobrevive al desmontaje de la fila", async () => {
    const { user } = renderKapi(<DataDemo />);
    await openVirtual(user);

    const first = screen.getAllByLabelText(/^Nota de /)[0];
    expect(first).toBeDefined();
    const label = first!.getAttribute("aria-label")!;
    await user.type(first!, "revisar");
    expect(first).toHaveValue("revisar");

    // Cambiar de pestaña desmonta la tabla entera: el caso extremo del desmontaje de fila.
    await user.click(screen.getByRole("tab", { name: "Completa" }));
    expect(screen.queryByLabelText(label)).toBeNull();

    await openVirtual(user);
    expect(screen.getByLabelText(label)).toHaveValue("revisar");
  });
});

describe("DataDemo · fila → detalle", () => {
  it("un clic en la fila abre el detalle y el checkbox no", async () => {
    const { user } = renderKapi(<DataDemo />);
    await user.click(screen.getByRole("tab", { name: "Fila → detalle" }));
    await user.click(screen.getAllByRole("checkbox", { name: /Seleccionar A1001/ })[0]!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("cell", { name: "Bruno Díaz 2" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("A1001");
    expect(dialog).toHaveTextContent("Bruno Díaz 2");
  });
});
