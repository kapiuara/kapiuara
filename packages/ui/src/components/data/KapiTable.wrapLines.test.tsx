import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiTable } from "./KapiTable";

type Row = { id: number; name: string; doc: string | null; city: string };
const rows: Row[] = [
  { id: 1, name: "Ana Pérez", doc: "30111222", city: "Salto" },
  { id: 2, name: "Luis Gómez", doc: null, city: "Paysandú" }
];

describe("KapiTable column wrap, tight and secondary", () => {
  it("a `wrap` column carries is-wrap on its header and cells; the others do not", () => {
    render(
      <KapiTable
        keyField="id"
        columns={[
          { key: "name" as const, label: "Nombre", wrap: true },
          { key: "city" as const, label: "Ciudad" }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toHaveClass("is-wrap");
    expect(screen.getByRole("cell", { name: "Ana Pérez" })).toHaveClass("is-wrap");
    expect(screen.getByRole("columnheader", { name: /Ciudad/ })).not.toHaveClass("is-wrap");
    expect(screen.getByRole("cell", { name: "Salto" })).not.toHaveClass("is-wrap");
  });

  it("a `tight` column carries is-tight on its header and cells", () => {
    render(
      <KapiTable
        keyField="id"
        columns={[
          { key: "name" as const, label: "Nombre" },
          { key: "city" as const, label: "Ciudad", tight: true }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("columnheader", { name: /Ciudad/ })).toHaveClass("is-tight");
    expect(screen.getByRole("cell", { name: "Salto" })).toHaveClass("is-tight");
    expect(screen.getByRole("cell", { name: "Ana Pérez" })).not.toHaveClass("is-tight");
  });

  it("`secondary` draws a second line under the value, inside the same cell", () => {
    render(
      <KapiTable
        keyField="id"
        columns={[
          { key: "name" as const, label: "Nombre", secondary: (r) => (r.doc ? `Doc. ${r.doc}` : null) },
          { key: "city" as const, label: "Ciudad" }
        ]}
        rows={rows}
      />
    );
    const sub = screen.getByText("Doc. 30111222");
    expect(sub).toHaveClass("kapi-cell-stack__sub");
    const cell = sub.closest("td");
    expect(cell).toHaveTextContent("Ana Pérez");
    expect(sub.parentElement).toHaveClass("kapi-cell-stack");
  });

  it("a row whose `secondary` is empty keeps the plain cell, with no wrapper", () => {
    render(
      <KapiTable
        keyField="id"
        columns={[
          { key: "name" as const, label: "Nombre", secondary: (r) => (r.doc ? `Doc. ${r.doc}` : null) }
        ]}
        rows={rows}
      />
    );
    const cell = screen.getByRole("cell", { name: "Luis Gómez" });
    expect(cell.querySelector(".kapi-cell-stack")).toBeNull();
  });

  it("a column without the new options renders exactly as before", () => {
    render(<KapiTable keyField="id" columns={[{ key: "city" as const, label: "Ciudad" }]} rows={rows} />);
    const cell = screen.getByRole("cell", { name: "Salto" });
    expect(cell.className).not.toMatch(/is-wrap|is-tight/);
    expect(cell.querySelector("span")).toBeNull();
  });
});
