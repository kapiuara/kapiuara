import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyPagination } from "./CapyPagination";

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
    <CapyPagination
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

describe("CapyPagination (DOM)", () => {
  it("es un nav nombrado con el rango y la página actual", () => {
    renderSuave(<Harness />);
    const nav = screen.getByRole("navigation", { name: "Paginación" });
    expect(nav).toHaveTextContent("1–10 de 42");
    expect(nav).toHaveTextContent("1 / 5");
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeEnabled();
  });

  it("siguiente/anterior cambian la página y se deshabilitan en los extremos", async () => {
    const onPageChange = vi.fn();
    const { user } = renderSuave(<Harness initialPage={4} onPageChange={onPageChange} />);
    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onPageChange).toHaveBeenLastCalledWith(5);
    expect(screen.getByRole("navigation")).toHaveTextContent("41–42 de 42");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);
  });

  it("una página fuera de rango se avisa con la página efectiva", () => {
    const onPageChange = vi.fn();
    renderSuave(<CapyPagination page={99} pageSize={10} total={42} onPageChange={onPageChange} />);
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it("el selector de tamaño cambia el pageSize", async () => {
    const onPageSizeChange = vi.fn();
    const { user } = renderSuave(<Harness onPageSizeChange={onPageSizeChange} />);
    await user.click(screen.getByRole("combobox", { name: "Filas por página" }));
    await user.click(screen.getByRole("option", { name: "25" }));
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(screen.getByRole("navigation")).toHaveTextContent("1–25 de 42");
  });

  it("sin onPageSizeChange no muestra el selector", () => {
    renderSuave(
      <CapyPagination page={1} pageSize={10} total={42} onPageChange={() => {}} pageSizeOptions={[10]} />
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
