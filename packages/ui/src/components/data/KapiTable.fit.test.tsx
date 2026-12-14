import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDataTable } from "./KapiDataTable";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./tableTypes";
import { overflowsInline } from "./useFitColumns";

type Row = { id: string; unit: string };
const COLUMNS: KapiTableColumn<Row>[] = [
  { key: "id", label: "Id", shrink: true },
  { key: "unit", label: "Unidades" }
];
const ROWS: Row[] = [{ id: "1", unit: "Facultad de Humanidades y Ciencias de la Educación" }];

/* jsdom no tiene layout: el desborde se simula con `scrollWidth` y `clientWidth` del área. */
const sizes = (scroll: number, client: number) => {
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => scroll });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => client });
};
afterEach(() => {
  delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
  delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
});

describe("overflowsInline", () => {
  it("only a real overflow counts (1px of rounding is not one, and no measure is not one)", () => {
    expect(overflowsInline(900, 800)).toBe(true);
    expect(overflowsInline(801, 800)).toBe(false);
    expect(overflowsInline(900, 0)).toBe(false);
  });
});

describe("KapiTable · columns fit the width", () => {
  it("a table wider than its area lets its data cells wrap (kapi-table2--fit)", () => {
    sizes(1200, 800);
    const { container } = renderKapi(<KapiTable columns={COLUMNS} rows={ROWS} />);
    expect(container.querySelector("table")).toHaveClass("kapi-table2--fit");
  });

  it("a table that fits keeps the base layout (cells hug their content)", () => {
    sizes(700, 800);
    const { container } = renderKapi(<KapiTable columns={COLUMNS} rows={ROWS} />);
    expect(container.querySelector("table")).not.toHaveClass("kapi-table2--fit");
  });

  it("the fit rule wraps data cells but never shrink, sticky or action cells", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiTable.css"), "utf8").replace(/\s+/g, " ");
    expect(css).toMatch(
      /\.kapi-table2--fit :is\(thead th, tbody td\):not\(\.is-shrink, \.is-sticky, \.kapi-cbcol, \.kapi-expandcol, \.kapi-actcol\) \{ white-space: normal; overflow-wrap: break-word;/
    );
  });

  it("the fit rule also lets data headers wrap: a long header no longer forces the scroll", () => {
    // «Mesas sin controles»: con los encabezados sin partir la tabla pedía 780px en 688 y caía al
    // scroll aunque las celdas ya partieran líneas. Las palabras no se cortan (sin `anywhere`).
    const css = readFileSync(join(import.meta.dirname, "KapiTable.css"), "utf8").replace(/\s+/g, " ");
    const at = css.indexOf(".kapi .kapi-table2--fit ");
    const selector = css.slice(at, css.indexOf("{", at));
    expect(selector).toContain("thead th");
    expect(css.slice(at, css.indexOf("}", at))).not.toContain("anywhere");
  });
});

describe("KapiDataTable · columns fit the width (same hook as KapiTable)", () => {
  it("a table wider than its area lets its data cells wrap (kapi-table2--fit)", () => {
    sizes(1077, 1062);
    const { container } = renderKapi(<KapiDataTable columns={COLUMNS} rows={ROWS} />);
    expect(container.querySelector("table")).toHaveClass("kapi-table2--fit");
  });

  it("a table that fits keeps the base layout", () => {
    sizes(700, 800);
    const { container } = renderKapi(<KapiDataTable columns={COLUMNS} rows={ROWS} />);
    expect(container.querySelector("table")).not.toHaveClass("kapi-table2--fit");
  });
});
