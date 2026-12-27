import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, useState } from "react";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { FILTER_BAR_PHONE_QUERY, KapiFilterBar } from "./KapiFilterBar";
import { KapiMenuButton } from "../overlays/KapiMenuButton";

describe("KapiFilterBar", () => {
  it("without a search the phone button keeps its word", () => {
    const { container, rerender } = render(<KapiFilterBar>x</KapiFilterBar>);
    expect(container.querySelector(".kapi-filterbar")).toHaveClass("kapi-filterbar--no-search");
    rerender(<KapiFilterBar search={<input aria-label="Buscar" />}>x</KapiFilterBar>);
    expect(container.querySelector(".kapi-filterbar")).not.toHaveClass("kapi-filterbar--no-search");
  });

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

  /* On a phone both buttons collapse to their icon (CSS hides «Filtros» and gives «Limpiar» a 0
     font-size). The name must not depend on that hidden text: a real browser can drop it. */
  it("names the icon-only toggle and clear buttons with an aria-label that does not depend on hidden text", async () => {
    toPhone();
    const { container } = render(
      <KapiFilterBar
        search={<input aria-label="Buscar" />}
        more={<button type="button">Folio</button>}
        activeCount={2}
        onClear={() => {}}
      >
        <button type="button">Sede</button>
      </KapiFilterBar>
    );
    const toggle = screen.getByRole("button", { name: "Filtros (2)" });
    expect(toggle).toHaveAttribute("aria-label", "Filtros (2)");
    const clear = screen.getByRole("button", { name: "Limpiar filtros" });
    expect(clear).toHaveAttribute("aria-label", "Limpiar filtros");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("at desktop width the toggle keeps its long text as its name", () => {
    render(
      <KapiFilterBar more={<button type="button">Folio</button>}>
        <button type="button">Sede</button>
      </KapiFilterBar>
    );
    expect(screen.getByRole("button", { name: "Más filtros" })).toHaveAttribute("aria-label", "Más filtros");
  });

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

  it("a KapiMenuButton in the overflow becomes its items, never a menu trigger inside the ⋯ menu", async () => {
    toPhone();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onTribunal = vi.fn();
    const onFuera = vi.fn();
    render(
      <KapiFilterBar
        actions={
          <>
            <KapiMenuButton
              label="Más acciones"
              items={[
                { id: "tribunal", label: "Aplicar tribunal", icon: <svg />, onClick: onTribunal },
                { id: "fuera", label: "Acta fuera de calendario", onClick: onFuera, disabled: true }
              ]}
            />
            <button type="button">Exportar</button>
            <button type="button">Agregar</button>
          </>
        }
      />
    );
    const more = screen.getByRole("button", { name: "Más acciones" });
    await userEvent.click(more);
    // Dentro del ⋯ no hay otro disparador de menú: los ítems están a la vista, agrupados bajo su rótulo.
    const pop = document.querySelector(".kapi-overflow-menu")!;
    expect(pop.querySelector('[aria-haspopup="menu"]')).toBeNull();
    const group = screen.getByRole("menu", { name: "Más acciones" });
    expect(group).toHaveTextContent("Más acciones");
    expect(screen.getByRole("button", { name: "Exportar" })).toBeInTheDocument();
    const fuera = screen.getByRole("menuitem", { name: "Acta fuera de calendario" });
    expect(fuera).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(fuera);
    expect(onFuera).not.toHaveBeenCalled();
    expect(more).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("menuitem", { name: "Aplicar tribunal" }));
    expect(onTribunal).toHaveBeenCalledTimes(1);
    expect(more).toHaveAttribute("aria-expanded", "false");
    // Es un error de uso: en desarrollo avisa que las acciones van como botones sueltos.
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("KapiMenuButton como acción"));
    warn.mockRestore();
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

  // `minOverflow={1}`: these pin how the row shares its room when ANYTHING that does not fit hides.
  // With the default (3) fewer than three left over stay in view: see `KapiFilterBar.overflow.test.tsx`.
  const bar = () => (
    <KapiFilterBar
      minOverflow={1}
      search={<input aria-label="Buscar" />}
      actions={<button type="button">Agregar</button>}
    >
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
      <KapiFilterBar
        minOverflow={1}
        search={<input aria-label="Buscar" />}
        actions={<button type="button">Agregar</button>}
      >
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

  // `minOverflow={1}`: the tight row exists when something hides; two filters left over no longer do.
  const bar = (sede: string) => (
    <KapiFilterBar
      minOverflow={1}
      search={<input aria-label="Buscar" />}
      activeCount={sede ? 1 : 0}
      onClear={() => {}}
    >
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

describe("KapiFilterBar · a long active filter in a tight row with table tools", () => {
  // Como la lista de Personas a 1280 con el menú lateral: la búsqueda, la sede puesta con un nombre
  // largo, «Más filtros 1», «Limpiar» y el «Columnas» que acopla la tabla. Ni con la búsqueda cediendo
  // su mínimo entra la sede entera: antes «Columnas» bajaba solo a un segundo renglón.
  const widths: Record<string, number> = {
    "kapi-filterbar__main": 830,
    "kapi-filterbar__clear": 137,
    "kapi-filterbar__tools": 131
  };
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const root = this.closest<HTMLElement>(".kapi-filterbar");
      const tight = root?.classList.contains("kapi-filterbar--tight") === true;
      const cls = Object.keys(widths).find((c) => this.classList.contains(c));
      let width = cls ? widths[cls]! : 0;
      // La búsqueda mide su base: 16rem, o 8rem con la fila justa.
      if (this.classList.contains("kapi-filterbar__search")) width = tight ? 128 : 256;
      if (this.classList.contains("kapi-filterbar__item")) {
        width = Number(this.querySelector<HTMLElement>("[data-w]")?.dataset.w ?? 0);
        // El navegador acota el filtro a lo que queda (el `max-width` de la fila justa): la fila menos
        // la búsqueda justa (8rem) menos lo que la barra midió del resto.
        const rest = parseFloat(root?.style.getPropertyValue("--kapi-filterbar-lead-rest") ?? "");
        if (tight && rest > 0)
          width = Math.min(width, Math.max(112, widths["kapi-filterbar__main"]! - 128 - rest));
      }
      if (this.classList.contains("kapi-filterbar__toggle")) {
        width = this.querySelector(".kapi-filterbar__count") ? 141 : 114;
      }
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  // El chip acotado corta su valor con «…»: su `scrollWidth` es el texto entero y su `clientWidth`, la
  // caja que le dejó la fila.
  beforeEach(() => {
    const chipBox = (el: HTMLElement) => el.parentElement?.getBoundingClientRect().width ?? 0;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.dataset.w ? chipBox(this) : 0;
      }
    });
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.dataset.w ? Number(this.dataset.w) : 0;
      }
    });
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
    for (const k of ["clientWidth", "scrollWidth"]) {
      Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get: () => 0 });
    }
  });

  // `value` es lo que la barra mira para saber que un filtro está puesto.
  const Chip = ({ label, w }: { label: string; w: number; value?: string }) => (
    <button type="button" data-w={w}>
      {label}
    </button>
  );
  // `minOverflow={1}`: with the default the one filter left over would stay in view on a second line.
  const bar = (sedeWidth: number) => (
    <KapiFilterBar minOverflow={1} search={<input aria-label="Buscar" />} activeCount={1} onClear={() => {}}>
      <Chip label="Sede" w={sedeWidth} value="2" />
      <Chip label="Carrera" w={145} />
    </KapiFilterBar>
  );

  it("gives the lead filter the exact room left in the row, so it truncates instead of wrapping", () => {
    // El resto de la fila: 141 (Más filtros 1) + 137 (Limpiar) + 131 (Columnas) = 409, así que el
    // filtro se acota a 830 − 128 (búsqueda justa) − 409 = 293 < 320.
    const { container } = render(bar(320));
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass("kapi-filterbar--tight");
    expect(root.style.getPropertyValue("--kapi-filterbar-lead-rest")).toBe("409px");
    expect(container.querySelector(".kapi-filterbar__primary")).toContainElement(
      screen.getByRole("button", { name: "Sede" })
    );
  });

  it("measuring again while the filter is cut keeps the same room", () => {
    // Acotado, la caja mide 293; la medida suma lo que corta su texto (320 en total) y no se mueve.
    const { container, rerender } = render(bar(320));
    rerender(bar(320));
    rerender(bar(320));
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass("kapi-filterbar--tight");
    expect(root.style.getPropertyValue("--kapi-filterbar-lead-rest")).toBe("409px");
  });

  it("measures again when a web font finishes loading (the widths change, the bar does not)", () => {
    const fonts = new EventTarget() as EventTarget & { ready: Promise<void> };
    fonts.ready = new Promise(() => {});
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    try {
      // Medida con la fuente de reemplazo, más ancha: «Limpiar» mide 167 y el resto suma 439.
      widths["kapi-filterbar__clear"] = 167;
      const { container } = render(bar(320));
      const root = container.firstElementChild as HTMLElement;
      expect(root.style.getPropertyValue("--kapi-filterbar-lead-rest")).toBe("439px");
      // Llega la fuente: «Limpiar» vuelve a 137 y el filtro recupera esos 30px.
      widths["kapi-filterbar__clear"] = 137;
      act(() => {
        fonts.dispatchEvent(new Event("loadingdone"));
      });
      expect(root.style.getPropertyValue("--kapi-filterbar-lead-rest")).toBe("409px");
    } finally {
      widths["kapi-filterbar__clear"] = 137;
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("a shorter value of the same filter gives the search its minimum back", () => {
    const { container, rerender } = render(bar(320));
    // «Sede Centro»: 256 + 150 + 141 + 137 + 131 = 815 entra en 830.
    rerender(bar(150));
    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveClass("kapi-filterbar--tight");
    expect(root.style.getPropertyValue("--kapi-filterbar-lead-rest")).toBe("");
  });

  it("keeps a consumer `style` on the root", () => {
    const { container } = render(
      <KapiFilterBar
        search={<input aria-label="Buscar" />}
        activeCount={1}
        onClear={() => {}}
        style={{ marginTop: 4 }}
      >
        <Chip label="Sede" w={320} value="2" />
      </KapiFilterBar>
    );
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe("4px");
  });

  it("CSS: in a tight row the lead filter is capped to that room and may shrink (ellipsis in the chip)", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const rules = parseRules(readFileSync(join(here, "KapiFilterBar.css"), "utf8"));
    const primary = rules.find((r) => r.selector.endsWith(".kapi-filterbar--tight .kapi-filterbar__primary"));
    expect(primary?.props.get("max-width")?.value).toContain("var(--kapi-filterbar-lead-rest");
    const item = rules.find((r) => r.selector.endsWith(".kapi-filterbar--tight .kapi-filterbar__item"));
    expect(item?.props.get("min-width")?.value).toBe("0");
    expect(item?.props.get("flex-shrink")?.value).toBe("1");
  });

  it("measures again when a filter changes its own text (a label that arrives after its options)", async () => {
    // El chip «Estado» se dibuja con «…» mientras cargan las opciones y después con «Creada», sin que la
    // barra vuelva a renderizar ni cambie de ancho: medido con «…», quedaba acotado de más.
    let grow: () => void = () => {};
    // `value` es lo que la barra mira para saber que el filtro está puesto.
    const Late = (_: { value: string }) => {
      const [w, setW] = useState(100);
      grow = () => setW(320);
      return (
        <button type="button" data-w={w}>
          {w === 100 ? "…" : "Sede Norte del Interior"}
        </button>
      );
    };
    const { container } = render(
      <KapiFilterBar
        minOverflow={1}
        search={<input aria-label="Buscar" />}
        activeCount={1}
        onClear={() => {}}
      >
        <Late value="1" />
        <Chip label="Carrera" w={145} />
      </KapiFilterBar>
    );
    const root = container.firstElementChild as HTMLElement;
    // 256 + 100 + 141 + 137 + 131 = 765 entra en 830.
    expect(root).not.toHaveClass("kapi-filterbar--tight");
    await act(async () => {
      grow();
    });
    expect(root).toHaveClass("kapi-filterbar--tight");
  });

  it("CSS: the lead filter never shrinks below its label and a piece of its value", () => {
    // Mesas a 1280: Carrera y Plan fijos se llevaban la fila y el piso de 7rem dejaba «Estado:» con el
    // valor («Creada») en 0. Con 13rem el chip toma su ancho (un valor corto, entero; uno largo, cortado
    // con un trozo a la vista); si ni eso entra, la fila baja de renglón en vez de esconder el valor.
    const here = dirname(fileURLToPath(import.meta.url));
    const rules = parseRules(readFileSync(join(here, "KapiFilterBar.css"), "utf8"));
    const tightPrimary = rules.filter(
      (r) => r.selector.includes(".kapi-filterbar--tight") && r.selector.endsWith(" .kapi-filterbar__primary")
    );
    expect(tightPrimary).toHaveLength(2);
    for (const rule of tightPrimary) {
      expect(rule.props.get("max-width")?.value).toMatch(/^max\(13rem, /);
    }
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

/*
 * Una pantalla que pasa sus filtros en un fragmento (`filters={<>…</>}` reenviado como `children`)
 * los recibe como UN filtro de la barra: una sola caja, y adentro la sede y el estado quedaban
 * pegados a 2px. La caja de un filtro separa sus cajas como la fila.
 */
describe("KapiFilterBar con varias cajas en un filtro", () => {
  it("un filtro que dibuja varias cajas las separa como la fila", () => {
    const rules = parseRules(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterBar.css"), "utf8")
    );
    const item = rules.find((r) => r.selector === ".kapi .kapi-filterbar__item");
    expect(item?.props.get("gap")?.value).toBe("var(--kapi-space-4)");
  });
});

/*
 * Un chip pendiente (valor sin opción todavía) reserva su techo para no saltar al llegar el nombre. En
 * la fila de filtros que se reparten no: la barra los mide y ese ancho prestado se encogía en la fila
 * justa sin cortar texto, así que la fila entraba y dejaba de entrar sin fin (`Maximum update depth`).
 * Lo reservan los fijos (`pinned`), que no se encogen ni se esconden.
 */
describe("KapiFilterBar y un chip pendiente", () => {
  it("en la fila que se reparte el chip pendiente mide su contenido", () => {
    const rules = parseRules(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterBar.css"), "utf8")
    );
    const item = rules.find(
      (r) => r.selector.includes(".kapi-filterbar__item") && r.selector.includes(".kapisel--pending")
    );
    expect(item?.props.get("width")?.value).toBe("auto");
  });
});

describe("KapiFilterBar · measurements that alternate do not loop", () => {
  // Lo de Mesas con la 2.27: el chip buscable medía de más con la fila holgada (no entra → justa) y de
  // menos con la justa (entra → holgada), y la barra alternaba en cada render hasta React #185.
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
        width = this.closest(".kapi-filterbar--tight") ? 100 : 500;
      }
      if (this.classList.contains("kapi-filterbar__toggle")) width = 141;
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  it("settles on the row that fits instead of flipping on every render", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(
      <KapiFilterBar
        minOverflow={1}
        search={<input aria-label="Buscar" />}
        activeCount={1}
        onClear={() => {}}
      >
        <button type="button" value="11">
          Carrera
        </button>
        <button type="button">Plan</button>
      </KapiFilterBar>
    );
    errors.mockRestore();
    expect(container.firstElementChild).toHaveClass("kapi-filterbar--tight");
    expect(screen.getByRole("button", { name: "Carrera" })).toBeInTheDocument();
  });
});

describe("KapiFilterBar · fragments", () => {
  it("a fragment passed as children counts as one filter per child, not one filter", () => {
    const { container } = render(
      <KapiFilterBar>
        <>
          <button type="button">Sede</button>
          <button type="button">Estado</button>
        </>
        <button type="button">Plan</button>
      </KapiFilterBar>
    );
    const items = container.querySelectorAll(".kapi-filterbar__primary > .kapi-filterbar__item");
    expect(Array.from(items, (el) => el.textContent)).toEqual(["Sede", "Estado", "Plan"]);
  });
});

/*
 * 2.29.0, `layout="grid"`: the filters of a real app had a different width each (the chip took its
 * text) and «Más filtros» sat between the filters and the actions. In the grid every filter is in
 * view in columns of the same width, the search and the actions share the top row, and the toggle
 * and clear close the filters, after the last one. On a phone everything is one column, full width.
 */
describe("KapiFilterBar · layout grid", () => {
  afterEach(() => act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: false })));
  const css = () =>
    parseRules(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterBar.css"), "utf8"));
  const bar = (extra: Partial<Parameters<typeof KapiFilterBar>[0]> = {}) => (
    <KapiFilterBar
      layout="grid"
      search={<input aria-label="Buscar" />}
      pinned={<button type="button">Carrera</button>}
      actions={
        <>
          <button type="button">Exportar</button>
          <button type="button">Agregar</button>
        </>
      }
      more={<button type="button">Folio</button>}
      activeCount={1}
      onClear={() => {}}
      {...extra}
    >
      <button type="button">Sede</button>
      <button type="button">Estado</button>
    </KapiFilterBar>
  );

  it("search and actions in the top row; every filter in the grid, then the toggle and clear", () => {
    const { container } = render(bar());
    const root = container.firstElementChild!;
    expect(root).toHaveClass("kapi-filterbar", "kapi-filterbar--grid");
    const main = root.querySelector(".kapi-filterbar__main")!;
    const grid = root.querySelector(".kapi-filterbar__grid")!;
    expect(main).toContainElement(screen.getByRole("textbox", { name: "Buscar" }));
    expect(main).toContainElement(screen.getByRole("button", { name: "Agregar" }));
    expect(main).toContainElement(screen.getByRole("button", { name: "Exportar" }));
    // The filters, in order, then «Más filtros» and «Limpiar»: nothing of the filters sits among the actions.
    const order = Array.from(grid.querySelectorAll("button"), (b) => b.textContent);
    expect(order).toEqual(["Carrera", "Sede", "Estado", "Más filtrosFiltros1", "Limpiar filtros"]);
    expect(main.querySelector(".kapi-filterbar__toggle")).toBeNull();
  });

  it("the toggle opens the secondary filters inside the same grid, before the toggle", async () => {
    const { container } = render(bar());
    expect(screen.queryByRole("button", { name: "Folio" })).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    await userEvent.click(toggle);
    const folio = screen.getByRole("button", { name: "Folio" });
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toContainElement(folio);
    const grid = container.querySelector(".kapi-filterbar__grid")!;
    const order = Array.from(grid.querySelectorAll("button"), (b) => b.textContent);
    expect(order.slice(0, 4)).toEqual(["Carrera", "Sede", "Estado", "Folio"]);
  });

  it("without `more` there is no toggle on a desktop: every filter is already in view", () => {
    render(bar({ more: undefined }));
    expect(screen.queryByRole("button", { name: /Más filtros/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sede" })).toBeInTheDocument();
  });

  it("on a phone the toggle sits by the search and opens the filters below, pinned always in view", async () => {
    act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: true }));
    const { container } = render(bar());
    const main = container.querySelector(".kapi-filterbar__main")!;
    const toggle = screen.getByRole("button", { name: /Filtros/ });
    expect(main).toContainElement(toggle);
    expect(screen.getByRole("button", { name: "Carrera" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sede" })).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Sede" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Folio" })).toBeInTheDocument();
  });

  it("the CSS: equal columns from a token-sized minimum, cells at full width, one column on a phone", () => {
    const rules = css();
    const grid = rules.find(
      (r) => r.selector.endsWith(".kapi-filterbar__grid") && r.props.has("grid-template-columns")
    );
    expect(grid?.props.get("display")?.value).toBe("grid");
    expect(grid?.props.get("grid-template-columns")?.value).toBe(
      "repeat(auto-fill, minmax(min(100%, var(--kapi-filterbar-col, 14rem)), 1fr))"
    );
    const phone = parseRules(
      readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterBar.css"), "utf8").slice(
        readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterBar.css"), "utf8").indexOf(
          "@media (max-width: 575px)"
        )
      )
    );
    // Row layout on a phone too: the filters stack one per line, at full width (no text-sized chips).
    for (const part of ["pinned", "primary", "more"]) {
      const rule = phone.find(
        (r) => r.selector.endsWith(`.kapi-filterbar__${part}`) && r.props.get("display")?.value === "grid"
      );
      expect(rule?.props.get("grid-template-columns")?.value, part).toBe("minmax(0, 1fr)");
    }
  });
});
