import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { setMediaMatches } from "../../test/matchMedia";
import { FILTER_BAR_PHONE_QUERY, KapiFilterBar } from "./KapiFilterBar";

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

  it("`pinned` keeps the required filters in the always-visible row, outside the toggle", async () => {
    const { container } = render(
      <KapiFilterBar
        search={<input aria-label="Buscar" />}
        pinned={
          <>
            <button type="button">Carrera</button>
            <button type="button">Plan</button>
          </>
        }
        more={<button type="button">Folio</button>}
      >
        <button type="button">Sede</button>
      </KapiFilterBar>
    );
    const pinned = container.querySelector<HTMLElement>(".kapi-filterbar__pinned")!;
    expect(pinned).toContainElement(screen.getByRole("button", { name: "Carrera" }));
    expect(pinned).toContainElement(screen.getByRole("button", { name: "Plan" }));
    // In the main row, right after the search, and not inside what the phone hides behind «Filtros».
    expect(pinned.parentElement).toHaveClass("kapi-filterbar__main");
    expect(pinned.previousElementSibling).toHaveClass("kapi-filterbar__search");
    expect(container.querySelector(".kapi-filterbar__primary")).not.toContainElement(pinned);
    // The toggle still only governs the other filters.
    await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
    expect(screen.getByRole("button", { name: "Carrera" })).toBeInTheDocument();
  });

  it("on a phone the CSS hides the primary filters but never the pinned ones", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(join(here, "KapiFilterBar.css"), "utf8");
    const phone = css.slice(css.indexOf("@media (max-width: 575px)"));
    const rules = parseRules(phone);
    const hidden = rules.filter((r) => r.props.get("display")?.value === "none").map((r) => r.selector);
    expect(hidden.some((sel) => sel.includes("kapi-filterbar__primary"))).toBe(true);
    expect(hidden.some((sel) => sel.includes("kapi-filterbar__pinned"))).toBe(false);
    const pinned = rules.find((r) => /\.kapi-filterbar__pinned$/.test(r.selector));
    expect(pinned?.props.get("flex-basis")?.value).toBe("100%");
  });
});

describe("KapiFilterBar · phone row", () => {
  afterEach(() => act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: false })));
  const toPhone = () => act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: true }));
  const actions = (
    <>
      <button type="button">Exportar</button>
      <button type="button">Códigos</button>
      <button type="button">Agregar</button>
    </>
  );

  it("keeps the last action in view and the others behind a ⋯ menu that closes on use", async () => {
    toPhone();
    const onExport = vi.fn();
    render(
      <KapiFilterBar
        search={<input aria-label="Buscar" />}
        actions={
          <>
            <button type="button" onClick={onExport}>
              Exportar
            </button>
            <button type="button">Agregar</button>
          </>
        }
      >
        <button type="button">Sede</button>
      </KapiFilterBar>
    );
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Exportar" })).not.toBeInTheDocument();
    const more = screen.getByRole("button", { name: "Más acciones" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "Exportar" }));
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Exportar" })).not.toBeInTheDocument();
  });

  it("flattens fragments: three actions are one in view and two in the menu", async () => {
    toPhone();
    render(<KapiFilterBar actions={actions} />);
    expect(screen.getByRole("button", { name: "Agregar" }).closest(".kapi-filterbar__lead")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(screen.getByRole("button", { name: "Exportar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Códigos" })).toBeInTheDocument();
  });

  it("a single action on a phone has no ⋯ menu", () => {
    toPhone();
    render(<KapiFilterBar actions={<button type="button">Agregar</button>} />);
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Más acciones" })).not.toBeInTheDocument();
  });

  it("on a desktop every action stays in the actions group, with no ⋯ menu", () => {
    render(<KapiFilterBar actions={actions} />);
    const group = document.querySelector(".kapi-filterbar__actions")!;
    for (const name of ["Exportar", "Códigos", "Agregar"])
      expect(group).toContainElement(screen.getByRole("button", { name }));
    expect(screen.queryByRole("button", { name: "Más acciones" })).not.toBeInTheDocument();
  });

  it("the phone CSS keeps the search and the toggle on one row (no 100% basis)", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(join(here, "KapiFilterBar.css"), "utf8");
    const rules = parseRules(css.slice(css.indexOf("@media (max-width: 575px)")));
    const search = rules.find((r) => /\.kapi-filterbar__search$/.test(r.selector));
    expect(search?.props.get("flex-basis")?.value).not.toBe("100%");
  });

  it("on a phone the docked tools go after the ⋯ and the lead action (row 1 is search, toggle, ⋯, lead)", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(join(here, "KapiFilterBar.css"), "utf8");
    const rules = parseRules(css.slice(css.indexOf("@media (max-width: 575px)")));
    const tools = rules.find((r) => /\.kapi-filterbar__tools$/.test(r.selector));
    expect(tools?.props.get("order")?.value).toBe("7");
  });

  it("draws an empty host where a table docks its tools", () => {
    render(<KapiFilterBar search={<input aria-label="Buscar" />} />);
    const host = document.querySelector(".kapi-filterbar__tools");
    expect(host).not.toBeNull();
    expect(host).toBeEmptyDOMElement();
  });
});

/*
 * Sin layout en jsdom: los anchos se simulan por clase (fila de 700px, búsqueda a su mínimo de 256,
 * cada filtro 150, acciones 140, botón 120, gaps 0). Prueba la regla de prioridad, no el pintado.
 */
describe("KapiFilterBar · filters that do not fit go to «Más filtros»", () => {
  const widths: Record<string, number> = {
    "kapi-filterbar__main": 700,
    "kapi-filterbar__search": 256,
    "kapi-filterbar__item": 150,
    "kapi-filterbar__actions": 140,
    "kapi-filterbar__toggle": 120
  };
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const cls = Object.keys(widths).find((c) => this.classList.contains(c));
      const width = cls ? widths[cls]! : 0;
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  const bar = () => (
    <KapiFilterBar search={<input aria-label="Buscar" />} actions={<button type="button">Agregar</button>}>
      <button type="button">Sede</button>
      <button type="button">Estado</button>
      <button type="button">Año</button>
    </KapiFilterBar>
  );

  it("keeps the first filters and the actions on the row and the rest behind the toggle", async () => {
    const { container } = render(bar());
    const primary = container.querySelector(".kapi-filterbar__primary")!;
    // 256 + 140 + 150 + 120 = 666 entra en 700; con dos filtros (816) ya no.
    expect(primary).toContainElement(screen.getByRole("button", { name: "Sede" }));
    expect(screen.queryByRole("button", { name: "Estado" })).not.toBeInTheDocument();
    expect(container.querySelector(".kapi-filterbar__actions")?.parentElement).toHaveClass(
      "kapi-filterbar__main"
    );
    // Sin `more`, el botón aparece igual porque hay filtros guardados, con cuántos son.
    expect(container.firstElementChild).not.toHaveClass("kapi-filterbar--no-more");
    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    await userEvent.click(toggle);
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    expect(panel).toContainElement(screen.getByRole("button", { name: "Estado" }));
    expect(panel).toContainElement(screen.getByRole("button", { name: "Año" }));
  });

  it("an active filter (with a value) takes a slot in view before an empty one, keeping the order", async () => {
    // Una app restaura la sede guardada: el tercer filtro tiene valor y sólo entra uno en la fila.
    const Filter = ({ label }: { label: string; value?: string | null }) => (
      <button type="button">{label}</button>
    );
    const { container } = render(
      <KapiFilterBar search={<input aria-label="Buscar" />} actions={<button type="button">Agregar</button>}>
        <Filter label="Estado" value={null} />
        <Filter label="Año" value="" />
        <Filter label="Sede" value="Norte" />
      </KapiFilterBar>
    );
    const primary = container.querySelector(".kapi-filterbar__primary")!;
    expect(primary).toContainElement(screen.getByRole("button", { name: "Sede" }));
    expect(screen.queryByRole("button", { name: "Estado" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
    const panel = container.querySelector(".kapi-filterbar__more")!;
    expect(panel).toContainElement(screen.getByRole("button", { name: "Estado" }));
    expect(panel).toContainElement(screen.getByRole("button", { name: "Año" }));
    // En el panel siguen en el orden dado.
    expect(Array.from(panel.querySelectorAll("button"), (b) => b.textContent)).toEqual(["Estado", "Año"]);
  });

  it("with room for all of them the desktop bar is unchanged", () => {
    widths["kapi-filterbar__main"] = 1200;
    try {
      const { container } = render(bar());
      const primary = container.querySelector(".kapi-filterbar__primary")!;
      for (const name of ["Sede", "Estado", "Año"]) {
        expect(primary).toContainElement(screen.getByRole("button", { name }));
      }
      expect(container.firstElementChild).toHaveClass("kapi-filterbar--no-more");
    } finally {
      widths["kapi-filterbar__main"] = 700;
    }
  });
});

describe("KapiFilterBar · a filter active on mount (a restored sede)", () => {
  // Como la lista de Personas: la sede restaurada, el «Buscar por» (siempre con su campo puesto) y
  // la carrera vacía. Un chip con valor mide más que uno en «Todas».
  const Chip = ({ label, value }: { label: string; value: string }) => (
    <button type="button" data-w={label === "Buscar por" ? 176 : value ? 178 : 145}>
      {label}
    </button>
  );
  const widths: Record<string, number> = {
    "kapi-filterbar__main": 700,
    "kapi-filterbar__search": 256,
    "kapi-filterbar__clear": 137
  };
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const cls = Object.keys(widths).find((c) => this.classList.contains(c));
      let width = cls ? widths[cls]! : 0;
      if (this.classList.contains("kapi-filterbar__item")) {
        width = Number(this.querySelector<HTMLElement>("[data-w]")?.dataset.w ?? 0);
      }
      if (this.classList.contains("kapi-filterbar__toggle")) {
        width = this.querySelector(".kapi-filterbar__count") ? 141 : 114;
      }
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  const bar = (sede: string) => (
    <KapiFilterBar search={<input aria-label="Buscar" />} activeCount={sede ? 1 : 0} onClear={() => {}}>
      <Chip label="Sede" value={sede} />
      <Chip label="Buscar por" value="nombre" />
      <Chip label="Carrera" value="" />
    </KapiFilterBar>
  );

  it("keeps the active chip in the row even when the row is tight, and the search yields", () => {
    // 256 + 137 (limpiar) + 141 (Más filtros 1) + 178 (la sede) = 712 no entra en 700: antes la fila
    // se quedaba sin ningún filtro y sólo se veía «Más filtros 1».
    const { container } = render(bar("2"));
    const primary = container.querySelector(".kapi-filterbar__primary");
    expect(primary).not.toBeNull();
    expect(primary).toContainElement(screen.getByRole("button", { name: "Sede" }));
    expect(screen.queryByRole("button", { name: "Buscar por" })).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("kapi-filterbar--tight");
  });

  it("clearing the filters restores the layout without remounting", () => {
    const { container, rerender } = render(bar("2"));
    const root = container.firstElementChild;
    rerender(bar(""));
    // Sin limpiar ni el «1»: 256 + 176 + 145 + 114 = 691 entra en 700. Con el ancho viejo de la sede
    // (178, medido con valor) no entraba y la sede quedaba escondida hasta volver a entrar.
    expect(container.firstElementChild).toBe(root);
    const primary = container.querySelector(".kapi-filterbar__primary")!;
    expect(primary).toContainElement(screen.getByRole("button", { name: "Sede" }));
    expect(primary).toContainElement(screen.getByRole("button", { name: "Buscar por" }));
    expect(screen.queryByRole("button", { name: "Carrera" })).not.toBeInTheDocument();
    expect(root).not.toHaveClass("kapi-filterbar--tight");
  });
});

describe("KapiFilterBar · a bar inside another", () => {
  it("warns in development naming the fix, once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { rerender } = render(
      <KapiFilterBar>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
      </KapiFilterBar>
    );
    rerender(
      <KapiFilterBar>
        <KapiFilterBar search={<input aria-label="Buscar" />} />
      </KapiFilterBar>
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/KapiFilterBar.*dentro de otro.*search.*more.*actions/s);
    warn.mockRestore();
  });

  it("a bar on its own does not warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(<KapiFilterBar search={<input aria-label="Buscar" />} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("KapiFilterBar · selects in the bar", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(join(here, "KapiFilterBar.css"), "utf8");
  it("a chip wrapped in a KapiField minWidth is sized by its label and value, not by the field", () => {
    expect(css).toMatch(/> \.kapi-field:has\(> \.kapisel--chip\) \{\s*min-width: 0 !important;/);
  });
  it("a field select in the bar has a ceiling", () => {
    expect(css).toMatch(/> \.kapisel:not\(\.kapisel--chip\) \{[^}]*max-width: 20rem;/);
  });
});
