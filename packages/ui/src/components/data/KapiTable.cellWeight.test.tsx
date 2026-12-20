import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";

type Row = { id: string; name: string; amount: number };
const rows: Row[] = [{ id: "1", name: "Ana", amount: 10 }];

describe("Grosor del texto de las celdas", () => {
  it("KapiTable con `cellWeight` marca la tabla y una columna con `weight` marca sus celdas", () => {
    renderKapi(
      <KapiTable
        cellWeight="regular"
        columns={[
          { key: "name", label: "Nombre" },
          { key: "amount", label: "Importe", weight: "bold" }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("table")).toHaveClass("kapi-table2--weight-regular");
    expect(screen.getByRole("cell", { name: "10" })).toHaveClass("is-weight-bold");
    expect(screen.getByRole("cell", { name: "Ana" })).not.toHaveClass("is-weight-bold");
  });

  it("KapiDataTable acepta las mismas props", () => {
    renderKapi(
      <KapiDataTable
        cellWeight="medium"
        columns={[
          { key: "name", label: "Nombre", weight: "regular" },
          { key: "amount", label: "Importe" }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("table")).toHaveClass("kapi-table2--weight-medium");
    expect(screen.getByRole("cell", { name: "Ana" })).toHaveClass("is-weight-regular");
  });

  it("sin las props no agrega clases de grosor (queda el seminegrita de siempre)", () => {
    renderKapi(<KapiTable columns={[{ key: "name", label: "Nombre" }]} rows={rows} />);
    expect(screen.getByRole("table").className).not.toMatch(/--weight-/);
    expect(screen.getByRole("cell", { name: "Ana" }).className).not.toMatch(/is-weight-/);
  });
});
