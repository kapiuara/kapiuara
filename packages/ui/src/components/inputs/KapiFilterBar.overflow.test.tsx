import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { FILTER_BAR_PHONE_QUERY, KapiFilterBar, KapiFilterBarGroup } from "./KapiFilterBar";

/*
 * 2.51.0: «`row` desalinea etiquetas, parte el rango de fechas y esconde 1 solo filtro en «Más
 * filtros»», and the rule of the user: «nunca esconder 1 o 2 cosas». The pure decision is
 * `filterBarPlan` / `filterBarGridVisible` (see `filterBarLogic.test.ts`); here, what the bar draws.
 * jsdom has no layout: the widths and the columns of the grid are given.
 */
const filter = (name: string) => (
  <button key={name} type="button">
    {name}
  </button>
);
const names = (root: Element | null) =>
  Array.from(root?.querySelectorAll("button") ?? [], (b) => b.textContent);

describe("KapiFilterBar · row: «Más filtros» never holds fewer than `minOverflow` filters", () => {
  // The search at its minimum (256) and one action (140) are always in the row; a filter is 150 wide
  // (or its `data-w`) and the toggle 120. jsdom gives no gaps.
  const widths: Record<string, number> = {
    "kapi-filterbar__main": 700,
    "kapi-filterbar__search": 256,
    "kapi-filterbar__actions": 140,
    "kapi-filterbar__toggle": 120
  };
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const cls = Object.keys(widths).find((c) => this.classList.contains(c));
      let width = cls ? widths[cls]! : 0;
      if (this.classList.contains("kapi-filterbar__item")) {
        width = Number(this.querySelector<HTMLElement>("[data-w]")?.dataset.w ?? 150);
      }
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
    widths["kapi-filterbar__main"] = 700;
  });

  const bar = (filters: string[], extra: Partial<Parameters<typeof KapiFilterBar>[0]> = {}) => (
    <KapiFilterBar
      search={<input aria-label="Buscar" />}
      actions={<button type="button">Agregar</button>}
      {...extra}
    >
      {filters.map(filter)}
    </KapiFilterBar>
  );
  const rowOf = (container: HTMLElement) => container.querySelector(".kapi-filterbar__primary");

  it("1 filter left over stays in view and the toggle has nothing to open", () => {
    // Two filters and the toggle (816) fit in 830; the three without it (846) do not. They fit with
    // the search yielding (718), so the row stays on one line: see «the search yields before the row
    // wraps» below.
    widths["kapi-filterbar__main"] = 830;
    const { container } = render(bar(["Sede", "Estado", "Año"]));
    expect(names(rowOf(container))).toEqual(["Sede", "Estado", "Año"]);
    const root = container.firstElementChild;
    expect(root).toHaveClass("kapi-filterbar--tight", "kapi-filterbar--no-more");
    expect(root).not.toHaveClass("kapi-filterbar--wrap");
    expect(screen.getByRole("button", { name: /Más filtros/ })).not.toHaveAttribute("aria-controls");
  });

  it("2 filters left over stay in view too, and the row wraps when not even a tight row fits", () => {
    // Only one filter and the toggle (666) fit in 700; with the search yielding the three need 718.
    const { container } = render(bar(["Sede", "Estado", "Año"]));
    expect(names(rowOf(container))).toEqual(["Sede", "Estado", "Año"]);
    expect(container.firstElementChild).toHaveClass("kapi-filterbar--wrap", "kapi-filterbar--no-more");
  });

  it("3 filters left over go behind «Más filtros», and the row does not wrap", async () => {
    const { container } = render(bar(["Sede", "Estado", "Año", "Plan"]));
    expect(names(rowOf(container))).toEqual(["Sede"]);
    const root = container.firstElementChild;
    expect(root).not.toHaveClass("kapi-filterbar--wrap");
    expect(root).not.toHaveClass("kapi-filterbar--no-more");
    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    await userEvent.click(toggle);
    expect(names(document.getElementById(toggle.getAttribute("aria-controls")!))).toEqual([
      "Estado",
      "Año",
      "Plan"
    ]);
  });

  it("`minOverflow={1}` hides whatever does not fit, even one filter", () => {
    widths["kapi-filterbar__main"] = 830;
    const { container } = render(bar(["Sede", "Estado", "Año"], { minOverflow: 1 }));
    expect(names(rowOf(container))).toEqual(["Sede", "Estado"]);
    expect(container.firstElementChild).not.toHaveClass("kapi-filterbar--wrap");
    expect(screen.queryByRole("button", { name: "Año" })).not.toBeInTheDocument();
  });

  it("`more` and the filters that do not fit open the SAME panel, and its filters count", async () => {
    // Two left over would stay in view; with one in `more` the panel holds three.
    const { container } = render(bar(["Sede", "Estado", "Año"], { more: filter("Folio") }));
    expect(names(rowOf(container))).toEqual(["Sede"]);
    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    await userEvent.click(toggle);
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!);
    expect(panel).toHaveClass("kapi-filterbar__more");
    expect(names(panel)).toEqual(["Estado", "Año", "Folio"]);
    expect(container.querySelectorAll(".kapi-filterbar__more")).toHaveLength(1);
  });

  it("with room for every filter nothing changes: one row, no wrap, no toggle", () => {
    widths["kapi-filterbar__main"] = 1200;
    const { container } = render(bar(["Sede", "Estado", "Año", "Plan"]));
    expect(names(rowOf(container))).toEqual(["Sede", "Estado", "Año", "Plan"]);
    expect(container.firstElementChild).toHaveClass("kapi-filterbar--no-more");
    expect(container.firstElementChild).not.toHaveClass("kapi-filterbar--wrap");
  });

  describe("KapiFilterBarGroup: a date range moves as one unit", () => {
    const range = (
      <KapiFilterBarGroup key="fecha" aria-label="Fecha" data-w="300">
        {filter("Desde")}
        {filter("Hasta")}
      </KapiFilterBarGroup>
    );
    const withRange = (after: string[], extra: Partial<Parameters<typeof KapiFilterBar>[0]> = {}) => (
      <KapiFilterBar
        search={<input aria-label="Buscar" />}
        actions={<button type="button">Agregar</button>}
        {...extra}
      >
        {filter("Sede")}
        {range}
        {after.map(filter)}
      </KapiFilterBar>
    );

    it("is never split between the row and the panel", async () => {
      // At 820 «Sede» and «Desde» alone (816 with the toggle) would fit: as two loose filters the
      // range was cut in half. The group (300) does not fit, so both dates go to the panel.
      widths["kapi-filterbar__main"] = 820;
      const { container } = render(withRange(["Plan"]));
      expect(names(rowOf(container))).toEqual(["Sede"]);
      expect(screen.queryByRole("button", { name: "Desde" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Hasta" })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
      const group = screen.getByRole("group", { name: "Fecha" });
      expect(group.parentElement).toHaveClass("kapi-filterbar__more");
      expect(names(group)).toEqual(["Desde", "Hasta"]);
    });

    it("is one box of the row, and counts the filters it holds", () => {
      // Only the range is left over: two filters, so it stays in view (the row wraps), in one box.
      const { container } = render(withRange([]));
      const items = container.querySelectorAll(".kapi-filterbar__primary > .kapi-filterbar__item");
      expect(Array.from(items, (el) => names(el))).toEqual([["Sede"], ["Desde", "Hasta"]]);
      expect(container.firstElementChild).toHaveClass("kapi-filterbar--wrap");
    });

    it("is a named group with the part `group`, and has no accessibility violations", async () => {
      widths["kapi-filterbar__main"] = 1200;
      const { container } = renderKapi(withRange([], { classNames: { group: "mine" } }));
      const group = screen.getByRole("group", { name: "Fecha" });
      expect(group).toHaveClass("kapi-filterbar__group", "mine");
      expect(group).toHaveAttribute("data-slot", "filterBar-group");
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

/*
 * The table tools demo, measured in Chromium: a bar of 816px with a search, ONE filter, the docked
 * «Columnas» and two actions. The filter stayed in view (one left over) but the row wrapped with the
 * search still at 16rem: the actions went to a second line although with the search at 8rem
 * everything fits on one. The search yields first; the row wraps only when not even so.
 */
describe("KapiFilterBar · row: the search yields before the row wraps", () => {
  const widths: Record<string, number> = {
    "kapi-filterbar__main": 816,
    "kapi-filterbar__item": 238,
    "kapi-filterbar__tools": 132,
    "kapi-filterbar__actions": 266,
    "kapi-filterbar__toggle": 120
  };
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const cls = Object.keys(widths).find((c) => this.classList.contains(c));
      let width = cls ? widths[cls]! : 0;
      // The search measures its basis: 16rem, or 8rem in the tight row.
      if (this.classList.contains("kapi-filterbar__search")) {
        width = this.closest(".kapi-filterbar--tight") ? 128 : 256;
      }
      return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
    widths["kapi-filterbar__main"] = 816;
  });
  const bar = (
    <KapiFilterBar
      search={<input aria-label="Buscar" />}
      actions={
        <>
          <button type="button">Exportar</button>
          <button type="button">Nuevo docente</button>
        </>
      }
    >
      {filter("Sede")}
    </KapiFilterBar>
  );

  it("fits with the search at its tight minimum: one line, the filter in view, no toggle", () => {
    // Loose: 256 + 238 + 132 + 266 = 892 > 816. Tight: 764.
    const { container } = render(bar);
    const root = container.firstElementChild;
    expect(names(container.querySelector(".kapi-filterbar__primary"))).toEqual(["Sede"]);
    expect(root).toHaveClass("kapi-filterbar--tight", "kapi-filterbar--no-more");
    expect(root).not.toHaveClass("kapi-filterbar--wrap");
  });

  it("does not fit even so: the row wraps and the search keeps its minimum", () => {
    widths["kapi-filterbar__main"] = 760;
    const { container } = render(bar);
    const root = container.firstElementChild;
    expect(names(container.querySelector(".kapi-filterbar__primary"))).toEqual(["Sede"]);
    expect(root).toHaveClass("kapi-filterbar--wrap", "kapi-filterbar--no-more");
    expect(root).not.toHaveClass("kapi-filterbar--tight");
  });
});

describe("KapiFilterBar · grid: «Más filtros» only when the filters pass two rows", () => {
  // A grid of three columns; a cell with `data-span` takes that many.
  beforeEach(() => {
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
      const style = real(el, pseudo);
      const columns = el.classList.contains("kapi-filterbar__grid") ? "200px 200px 200px" : "";
      const wide = el.querySelector("[data-span]");
      const span =
        (el.closest(".kapi-filterbar__more") && wide?.getAttribute("data-span-panel")) ||
        wide?.getAttribute("data-span");
      return new Proxy(style, {
        get: (target, key) => {
          if (key === "gridTemplateColumns") return columns;
          // As Chromium resolves `grid-column: span 2`: the span in the start, the end in `auto`.
          if (key === "gridColumnStart") return span ? `span ${span}` : "auto";
          if (key === "gridColumnEnd") return "auto";
          const value: unknown = Reflect.get(target, key);
          return typeof value === "function" ? value.bind(target) : value;
        }
      });
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: false }));
  });

  const many = (count: number) => Array.from({ length: count }, (_, i) => `F${i + 1}`);
  const bar = (filters: string[], extra: Partial<Parameters<typeof KapiFilterBar>[0]> = {}) => (
    <KapiFilterBar layout="grid" search={<input aria-label="Buscar" />} {...extra}>
      {filters.map(filter)}
    </KapiFilterBar>
  );
  const inView = (container: HTMLElement) => names(container.querySelector(".kapi-filterbar__primary"));

  it("two rows of filters: every filter in view and no toggle (unchanged)", () => {
    const { container } = render(bar(many(6)));
    expect(inView(container)).toEqual(many(6));
    expect(screen.queryByRole("button", { name: /Más filtros/ })).not.toBeInTheDocument();
  });

  it("1 or 2 filters past the second row stay in view: no toggle for them", () => {
    const { container } = render(bar(many(8)));
    expect(inView(container)).toEqual(many(8));
    expect(screen.queryByRole("button", { name: /Más filtros/ })).not.toBeInTheDocument();
  });

  it("3 filters past the second row go behind «Más filtros», which opens them in the same grid", async () => {
    const { container } = render(bar(many(9)));
    expect(inView(container)).toEqual(many(6));
    expect(screen.queryByRole("button", { name: "F7" })).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Más filtros/ });
    expect(toggle.parentElement).toHaveClass("kapi-filterbar__gridend");
    await userEvent.click(toggle);
    const grid = container.querySelector(".kapi-filterbar__grid")!;
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toBe(grid);
    expect(names(grid.querySelector(".kapi-filterbar__more"))).toEqual(["F7", "F8", "F9"]);
    // Each one in its own cell, like the filters in view.
    expect(grid.querySelectorAll(".kapi-filterbar__more > .kapi-filterbar__item")).toHaveLength(3);
  });

  it("`minOverflow={1}` hides even one filter past the second row", () => {
    const { container } = render(bar(many(7), { minOverflow: 1 }));
    expect(inView(container)).toEqual(many(6));
    expect(screen.getByRole("button", { name: /Más filtros/ })).toBeInTheDocument();
  });

  it("`more` and the filters past the second row open the SAME panel, and its filters count", async () => {
    const more = (
      <>
        {filter("Folio")}
        {filter("Libro")}
      </>
    );
    const { container } = render(bar(many(7), { more }));
    expect(inView(container)).toEqual(many(6));
    await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
    expect(container.querySelectorAll(".kapi-filterbar__more")).toHaveLength(1);
    expect(names(container.querySelector(".kapi-filterbar__more"))).toEqual(["F7", "Folio", "Libro"]);
  });

  it("the pinned filters take their cells first and are never hidden", () => {
    // One pinned and nine filters in three columns: five filters fill the second row.
    const { container } = render(bar(many(9), { pinned: filter("Carrera") }));
    expect(names(container.querySelector(".kapi-filterbar__pinned"))).toEqual(["Carrera"]);
    expect(inView(container)).toEqual(many(5));
  });

  it("a filter that measures less in the panel than in the row stays in the panel", async () => {
    // F6 takes two columns in the row, where it does not fit, and one in the panel, where it would.
    const { container } = render(
      <KapiFilterBar layout="grid" search={<input aria-label="Buscar" />}>
        {many(5).map(filter)}
        <button type="button" data-span="2" data-span-panel="1">
          F6
        </button>
        {["F7", "F8", "F9"].map(filter)}
      </KapiFilterBar>
    );
    await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
    expect(inView(container)).toEqual(many(5));
    expect(names(container.querySelector(".kapi-filterbar__more"))).toEqual(["F6", "F7", "F8", "F9"]);
  });

  it("a group of two columns at the end of the second row moves whole", async () => {
    // Row 1: F1–F3. Row 2: F4, F5 and one free column, where the range (two columns) does not fit.
    const { container } = render(
      <KapiFilterBar layout="grid">
        {many(5).map(filter)}
        <KapiFilterBarGroup aria-label="Fecha" data-span="2">
          {filter("Desde")}
          {filter("Hasta")}
        </KapiFilterBarGroup>
        {filter("Plan")}
      </KapiFilterBar>
    );
    expect(inView(container)).toEqual(many(5));
    await userEvent.click(screen.getByRole("button", { name: /Más filtros/ }));
    expect(names(container.querySelector(".kapi-filterbar__more"))).toEqual(["Desde", "Hasta", "Plan"]);
    expect(names(screen.getByRole("group", { name: "Fecha" }))).toEqual(["Desde", "Hasta"]);
  });

  it("on a phone «Filtros» still opens every filter in one column (unchanged)", async () => {
    act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: true }));
    const { container } = render(bar(many(9)));
    expect(screen.queryByRole("button", { name: "F1" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Filtros/ }));
    expect(inView(container)).toEqual(many(9));
    expect(container.querySelector(".kapi-filterbar__more")).toBeNull();
  });
});
