import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: number; name: string };
const rows: Row[] = [{ id: 1, name: "Ana" }];
const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "id" as const, label: "Id" }
];

// En un contenedor angosto (container query, ver KapiTable.css) los botones con ícono muestran solo el
// ícono: la etiqueta pasa a ser solo para lectores de pantalla. jsdom no evalúa container queries, así
// que acá se fija el contrato de marcado del que dependen esas reglas.
describe("KapiTable · barra compacta", () => {
  it("los botones con ícono marcan su etiqueta para ocultarla en angosto sin perder el nombre accesible", () => {
    renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        keyField="id"
        exportCsv
        columnToggle
        onRefresh={() => {}}
        toolbarActions={[
          { id: "pdf", label: "PDF", icon: <svg />, onAction: () => {} },
          { id: "plain", label: "Sin ícono", onAction: () => {} },
          {
            id: "exp",
            label: "Exportar",
            icon: <svg />,
            items: [{ id: "x", label: "Excel", onAction: () => {} }]
          }
        ]}
      />
    );
    for (const name of ["PDF", "Recargar", "Exportar CSV", "Columnas", "Exportar"]) {
      const btn = screen.getByRole("button", { name });
      expect(btn).toHaveClass("kapi-tabletools__chip--icon");
      expect(btn.querySelector(".kapi-tabletools__label")).toHaveTextContent(name);
    }
    // Sin ícono, la etiqueta es lo único visible: no se oculta.
    expect(screen.getByRole("button", { name: "Sin ícono" })).not.toHaveClass("kapi-tabletools__chip--icon");
    // Los chevrons de los desplegables se esconden en angosto.
    expect(
      screen.getByRole("button", { name: "Columnas" }).querySelector(".kapi-tabletools__chevron")
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Exportar" }).querySelector(".kapi-tabletools__chevron")
    ).not.toBeNull();
  });
});
