import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiPagination } from "./KapiPagination";

const Harness = ({
  initialPage = 1,
  onPageChange,
  onPageSizeChange
}: {
  initialPage?: number;
  onPageChange?: (p: number) => void;
  onPageSizeChange?: (s: number) => void;
}) => {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(10);
  return (
    <KapiPagination
      page={page}
      pageSize={pageSize}
      total={42}
      pageSizeOptions={[10, 25]}
      onPageChange={(p) => {
        onPageChange?.(p);
        setPage(p);
      }}
      onPageSizeChange={(s) => {
        onPageSizeChange?.(s);
        setPageSize(s);
      }}
    />
  );
};

describe("KapiPagination (DOM)", () => {
  it("es un nav nombrado con el rango y la página actual", () => {
    renderKapi(<Harness />);
    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expect(nav).toHaveTextContent("1–10 de 42");
    expect(nav).toHaveTextContent("1 / 5");
    expect(screen.getByRole("button", { name: "Página anterior" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Página siguiente" })).not.toHaveAttribute("aria-disabled");
  });

  it("siguiente/anterior cambian la página y se deshabilitan en los extremos", async () => {
    const onPageChange = vi.fn();
    const { user } = renderKapi(<Harness initialPage={4} onPageChange={onPageChange} />);
    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onPageChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("navigation")).toHaveTextContent("41–42 de 42");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);
  });

  it("llegar a la última página con el teclado no pierde el foco; el botón inactivo ignora la activación", async () => {
    const onPageChange = vi.fn();
    const { user } = renderKapi(<Harness initialPage={4} onPageChange={onPageChange} />);
    const next = screen.getByRole("button", { name: "Página siguiente" });
    next.focus();
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenLastCalledWith(5);
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveFocus();
    expect(screen.getByRole("navigation")).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard("{Enter}");
    await user.click(next);
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("navigation")).toHaveTextContent("5 / 5");
  });

  it("en la primera página, Anterior es enfocable pero no retrocede", async () => {
    const onPageChange = vi.fn();
    const { user } = renderKapi(<Harness onPageChange={onPageChange} />);
    await user.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("una página fuera de rango se avisa con la página efectiva", () => {
    const onPageChange = vi.fn();
    renderKapi(<KapiPagination page={99} pageSize={10} total={42} onPageChange={onPageChange} />);
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it("el selector de tamaño cambia el pageSize", async () => {
    const onPageSizeChange = vi.fn();
    const { user } = renderKapi(<Harness onPageSizeChange={onPageSizeChange} />);
    await user.click(screen.getByRole("combobox", { name: "Filas por página" }));
    await user.click(screen.getByRole("option", { name: "25" }));
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(screen.getByRole("navigation")).toHaveTextContent("1–25 de 42");
  });

  it("sin onPageSizeChange no muestra el selector", () => {
    renderKapi(
      <KapiPagination page={1} pageSize={10} total={42} onPageChange={() => {}} pageSizeOptions={[10]} />
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("primera y última saltan a los extremos y quedan aria-disabled (enfocables) al llegar", async () => {
    const onPageChange = vi.fn();
    const { user } = renderKapi(<Harness initialPage={3} onPageChange={onPageChange} />);
    const first = screen.getByRole("button", { name: "Primera página" });
    const last = screen.getByRole("button", { name: "Última página" });
    expect(first).not.toHaveAttribute("aria-disabled");
    expect(last).not.toHaveAttribute("aria-disabled");
    await user.click(last);
    expect(onPageChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("navigation")).toHaveTextContent("5 / 5");
    expect(last).toHaveAttribute("aria-disabled", "true");
    await user.click(last);
    expect(onPageChange).toHaveBeenCalledTimes(1);
    await user.click(first);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("navigation")).toHaveTextContent("1 / 5");
    expect(first).toHaveAttribute("aria-disabled", "true");
    first.focus();
    await user.keyboard("{Enter}");
    expect(first).toHaveFocus();
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });

  it("el orden en el DOM es primera, anterior, indicador, siguiente, última", () => {
    renderKapi(<Harness initialPage={2} />);
    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(names.filter(Boolean)).toEqual([
      "Primera página",
      "Página anterior",
      "Página siguiente",
      "Última página"
    ]);
    const nav = screen.getByRole("navigation");
    const indicator = nav.querySelector("[aria-live]") as HTMLElement;
    const prev = screen.getByRole("button", { name: "Página anterior" });
    const next = screen.getByRole("button", { name: "Página siguiente" });
    expect(prev.compareDocumentPosition(indicator) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(indicator.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("showEdges={false} saca primera y última", () => {
    renderKapi(
      <KapiPagination page={2} pageSize={10} total={42} onPageChange={() => {}} showEdges={false} />
    );
    expect(screen.queryByRole("button", { name: "Primera página" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Última página" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeInTheDocument();
  });

  it("los textos de primera y última salen del registro de labels", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ pagination: { firstPage: "First page", lastPage: "Last page" } }}>
        <KapiPagination page={2} pageSize={10} total={42} onPageChange={() => {}} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "First page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Last page" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (con un botón inactivo)", async () => {
    const { container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
