import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KapiFilterBar } from "./KapiFilterBar";

describe("KapiFilterBar", () => {
  it("is a labelled group with the primary filters in view and the rest behind a toggle", async () => {
    render(
      <KapiFilterBar more={<button type="button">Folio</button>}>
        <button type="button">Sede</button>
      </KapiFilterBar>
    );
    expect(screen.getByRole("group", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sede" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Folio" })).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Folio" })).toBeInTheDocument();
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toContainElement(
      screen.getByRole("button", { name: "Folio" })
    );
  });

  it("shows how many filters are active and clears them", async () => {
    const onClear = vi.fn();
    const { rerender } = render(
      <KapiFilterBar more={<span>x</span>} activeCount={3} onClear={onClear}>
        <span>a</span>
      </KapiFilterBar>
    );
    expect(screen.getByRole("button", { name: /Más filtros/ })).toHaveTextContent("3");
    await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(onClear).toHaveBeenCalledTimes(1);

    rerender(
      <KapiFilterBar more={<span>x</span>} activeCount={0} onClear={onClear}>
        <span>a</span>
      </KapiFilterBar>
    );
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });

  it("without `more` the toggle only opens the filters on a phone", () => {
    const { container } = render(
      <KapiFilterBar search={<input aria-label="Buscar" />} actions={<button type="button">Agregar</button>}>
        <span>a</span>
      </KapiFilterBar>
    );
    expect(container.firstElementChild).toHaveClass("kapi-filterbar--no-more");
    expect(screen.getByRole("textbox", { name: "Buscar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
  });

  it("starts open with `defaultExpanded`", () => {
    render(
      <KapiFilterBar more={<button type="button">Folio</button>} defaultExpanded>
        <span>a</span>
      </KapiFilterBar>
    );
    expect(screen.getByRole("button", { name: "Folio" })).toBeInTheDocument();
  });
});
