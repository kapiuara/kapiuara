import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: string; name: string };
const rows: Row[] = Array.from({ length: 50 }, (_, i) => ({ id: `r${i + 1}`, name: `Fila ${i + 1}` }));
const columns = [{ key: "name" as const, label: "Nombre" }];

describe("KapiTable: paginación con números de página", () => {
  it('modo servidor con `variant: "numbered"` dibuja un botón por página y marca la actual', () => {
    const onPageChange = vi.fn();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows.slice(0, 10)}
        pagination={{ page: 1, pageSize: 10, total: 50, onPageChange, variant: "numbered" }}
      />
    );
    expect(screen.getByRole("button", { name: "Página 1" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Página 2" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('modo cliente con `variant: "numbered"` cambia de página con el número', () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ mode: "client", pageSize: 10, variant: "numbered" }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Página 3" }));
    expect(screen.getByText("Fila 21")).toBeInTheDocument();
    expect(screen.queryByText("Fila 1")).not.toBeInTheDocument();
  });

  it("sin `variant` sigue el estilo de rango, sin números de página", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows.slice(0, 10)}
        pagination={{ page: 1, pageSize: 10, total: 50, onPageChange: vi.fn() }}
      />
    );
    expect(screen.queryByRole("button", { name: "Página 2" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeInTheDocument();
  });
});
