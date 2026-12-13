import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { KapiGrid } from "./KapiGrid";
import { stacksOnNarrow } from "./gridSpanLogic";

/*
 * Un formulario en dos columnas dentro de un teléfono (o de una caja angosta) recortaba los selects:
 * con pocas columnas, bajo 576px de ancho de la GRILLA cada hijo ocupa la fila entera. jsdom no
 * aplica CSS: acá se prueba la clase que escribe el componente y la regla que la usa.
 */
const here = dirname(fileURLToPath(import.meta.url));

describe("stacksOnNarrow", () => {
  it("stacks grids of two to four tracks, unless turned off", () => {
    expect(stacksOnNarrow(2, true)).toBe(true);
    expect(stacksOnNarrow(4, true)).toBe(true);
    expect(stacksOnNarrow(2, false)).toBe(false);
    expect(stacksOnNarrow(1, true)).toBe(false);
    expect(stacksOnNarrow(12, true)).toBe(false);
    expect(stacksOnNarrow(undefined, true)).toBe(false);
  });
});

describe("KapiGrid · one column when the grid is narrow", () => {
  const field = (n: number) => Array.from({ length: n }, (_, i) => <div key={i}>campo {i}</div>);

  it("`cols={2}` stacks below 576px of its own width, and keeps its two columns when wide", () => {
    const { container } = renderKapi(<KapiGrid cols={2}>{field(4)}</KapiGrid>);
    const grid = container.querySelector(".kapi-gridx")!;
    expect(grid).toHaveClass("kapi-gridx--stack");
    // Las dos columnas de siempre siguen escritas: el ancho de escritorio no cambia.
    expect((grid as HTMLElement).style.gridTemplateColumns).toMatch(/^repeat\(2, minmax\(0(px)?, 1fr\)\)$/);
  });

  it("`columns={2}` (with plain children) stacks too", () => {
    const { container } = renderKapi(<KapiGrid columns={2}>{field(2)}</KapiGrid>);
    expect(container.querySelector(".kapi-gridx")).toHaveClass("kapi-gridx--span", "kapi-gridx--stack");
  });

  it("`stackOnNarrow={false}`, `responsive`, wide grids and auto-fit grids keep their own rules", () => {
    const { container } = renderKapi(
      <>
        <KapiGrid cols={2} stackOnNarrow={false}>
          {field(2)}
        </KapiGrid>
        <KapiGrid cols={3} responsive>
          {field(3)}
        </KapiGrid>
        <KapiGrid cols={6}>{field(6)}</KapiGrid>
        <KapiGrid min="sm">{field(2)}</KapiGrid>
      </>
    );
    expect(container.querySelectorAll(".kapi-gridx--stack")).toHaveLength(0);
  });

  it("the CSS makes every child (but a KapiCol, which keeps its spans) take the whole row", () => {
    const css = readFileSync(join(here, "layout-primitives.css"), "utf8");
    const narrow = css.slice(css.indexOf("@container kapi-gridstack (max-width: 575px)"));
    expect(narrow.length).toBeLessThan(css.length);
    const rule = parseRules(narrow).find((r) => r.selector.includes("kapi-gridx--stack"));
    expect(rule?.props.get("grid-column")?.value).toBe("1 / -1");
    const span = css.slice(css.indexOf("@container kapi-span (max-width: 575px)"));
    expect(span.length).toBeLessThan(css.length);
    const spanRule = parseRules(span).find((r) => r.selector.includes("kapi-gridx--stack"));
    expect(spanRule?.selector).toContain(":not(.kapi-col)");
    expect(spanRule?.props.get("grid-column")?.value).toBe("1 / -1");
  });
});
