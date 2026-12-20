import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";
import { KapiTableFilter } from "./KapiTableFilter";

const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "city" as const, label: "Ciudad" }
];

describe("KapiTableFilter sin selector de columnas (búsqueda de un solo parámetro)", () => {
  it("con `columnSelect={false}` dibuja sólo el campo y emite el texto con `column: null`", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiTableFilter value={{ text: "", column: null }} onChange={onChange} columnSelect={false} />
    );
    expect(screen.queryByRole("combobox", { name: "Columna del filtro" })).not.toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "Filtrar tabla" }), "a");
    expect(onChange).toHaveBeenLastCalledWith({ text: "a", column: null });
  });

  it("sin selector, una columna que venía en `value` no se arrastra al tipear", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiTableFilter value={{ text: "", column: "city" }} onChange={onChange} columnSelect={false} />
    );
    await user.type(screen.getByRole("searchbox", { name: "Filtrar tabla" }), "b");
    expect(onChange).toHaveBeenLastCalledWith({ text: "b", column: null });
  });

  it("por defecto sigue mostrando el selector de columnas", () => {
    renderKapi(<KapiTableFilter value={{ text: "", column: null }} onChange={vi.fn()} columns={columns} />);
    expect(screen.getByRole("combobox", { name: "Columna del filtro" })).toBeInTheDocument();
  });

  it("KapiTable con `filterColumnSelect={false}` muestra el buscador sin el selector", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={[{ id: "1", name: "Ana", city: "Salto" }]}
        filterable
        filterColumnSelect={false}
      />
    );
    expect(screen.getByRole("searchbox", { name: "Filtrar tabla" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Columna del filtro" })).not.toBeInTheDocument();
  });
});
