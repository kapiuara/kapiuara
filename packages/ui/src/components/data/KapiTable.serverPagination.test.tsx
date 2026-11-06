import { screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPagination } from "./KapiPagination";
import { KapiTable } from "./KapiTable";

type Row = { id: string; name: string };
const rowsFrom = (from: number, count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: `r${from + i}`, name: `Fila ${from + i}` }));
const columns = [{ key: "name" as const, label: "Nombre" }];

describe("Paginación de servidor: sin total todavía no se corrige la página (DOM)", () => {
  it("KapiTable cargando con `total: 0` no devuelve la página a 1", () => {
    const onPageChange = vi.fn();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={[]}
        loading
        pagination={{ page: 3, pageSize: 10, total: 0, onPageChange }}
      />
    );
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("KapiTable cargando no corrige la página aunque conserve un total viejo más chico", () => {
    const onPageChange = vi.fn();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={[]}
        loading
        pagination={{ page: 3, pageSize: 10, total: 12, onPageChange }}
      />
    );
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("un padre que pide cada página al servidor llega a la página 2 con «Siguiente»", async () => {
    const fetchPage = (page: number) =>
      new Promise<{ rows: Row[]; total: number }>((resolve) =>
        setTimeout(() => resolve({ rows: rowsFrom((page - 1) * 10 + 1, 10), total: 45 }), 10)
      );
    const Owner = () => {
      const [page, setPage] = useState(1);
      const [data, setData] = useState<{ rows: Row[]; total: number } | undefined>();
      useEffect(() => {
        let live = true;
        setData(undefined);
        void fetchPage(page).then((next) => {
          if (live) setData(next);
        });
        return () => {
          live = false;
        };
      }, [page]);
      return (
        <KapiTable
          columns={columns}
          rows={data?.rows ?? []}
          loading={!data}
          pagination={{ page, pageSize: 10, total: data?.total ?? 0, onPageChange: setPage }}
        />
      );
    };
    const { user } = renderKapi(<Owner />);
    await screen.findByText("Fila 1");
    await user.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(await screen.findByText("Fila 11")).toBeInTheDocument();
  });

  it("KapiPagination con `total: 0` no avisa una página corregida", () => {
    const onPageChange = vi.fn();
    renderKapi(<KapiPagination page={3} pageSize={10} total={0} onPageChange={onPageChange} />);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("con datos, una página fuera de rango se sigue corrigiendo (comportamiento previo)", () => {
    const onPageChange = vi.fn();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rowsFrom(1, 10)}
        pagination={{ page: 9, pageSize: 10, total: 45, onPageChange }}
      />
    );
    expect(onPageChange).toHaveBeenCalledWith(5);
    const standalone = vi.fn();
    renderKapi(<KapiPagination page={9} pageSize={10} total={45} onPageChange={standalone} />);
    expect(standalone).toHaveBeenCalledWith(5);
  });
});
