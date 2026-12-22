import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.51.0, `layout="row"`: «`row` desalinea etiquetas, parte el rango de fechas y esconde 1 solo filtro
 * en «Más filtros»». Measured in Chromium at 1280px before the fix: the search ended at y=79, a
 * `KapiField` with its label above at y=90 and «Más filtros» at y=75. The row centered its boxes, and
 * a labelled field is taller than a search or a chip. Now every control of a line ends on the same
 * line; a group of filters is one box that never breaks; and a row that keeps every filter in view
 * (fewer left over than `minOverflow`) lets each filter wrap on its own.
 * jsdom does not apply CSS: the source is checked (the geometry was measured in Chromium).
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiFilterBar.css"), "utf8"));
const rule = (selector: string, context?: string) =>
  rules.find((r) => r.selector === selector && (context === undefined || r.context.includes(context)));

it("the controls of the row end on the same line, in the row and inside its group of filters", () => {
  expect(rule(".kapi .kapi-filterbar__main")?.props.get("align-items")?.value).toBe("end");
  // One class more than `.kapi .kapi-filters`, which centers.
  expect(rule(".kapi .kapi-filterbar .kapi-filterbar__primary")?.props.get("align-items")?.value).toBe("end");
});

it("a box shorter than a control stays centered on the control line, not at the bottom of the row", () => {
  for (const part of ["item", "actions", "tools", "lead"]) {
    const box = rule(`.kapi .kapi-filterbar__${part}`);
    expect(box?.props.get("min-height")?.value, part).toBe("var(--kapi-ctl-h)");
    expect(box?.props.get("align-items")?.value, part).toBe("center");
  }
  const small = rule(".kapi .kapi-filterbar__main > :is(.kapi-filterbar__toggle, .kapi-filterbar__clear)");
  expect(small?.props.get("margin-block-end")?.value).toBe(
    "calc((var(--kapi-ctl-h) - var(--kapi-ctl-h-sm)) / 2)"
  );
});

it("a group of filters is one box that never breaks in the middle", () => {
  const group = rule(".kapi .kapi-filterbar__group");
  expect(group?.props.get("display")?.value).toBe("flex");
  expect(group?.props.get("flex-wrap")?.value).toBe("nowrap");
  expect(group?.props.get("align-items")?.value).toBe("end");
  // The row never shrinks or breaks the box that holds it either.
  expect(rule(".kapi .kapi-filterbar__item")?.props.get("flex")?.value).toBe("none");
});

it("a group takes two columns of a grid, like a date range, only when the grid has them", () => {
  const span = rules.find((r) => r.props.get("grid-column")?.value === "span 2");
  expect(span?.context).toContain("@container");
  expect(span?.selector).toContain(".kapi-filterbar__item:has(> .kapi-filterbar__group)");
  // In the panel of the row the group is a direct cell.
  expect(span?.selector).toMatch(/,\s*\.kapi-filterbar__group\s*\)/);
});

it("a row that keeps every filter in view lets each one wrap on its own, at desktop widths only", () => {
  const wrap = rule(".kapi .kapi-filterbar--wrap .kapi-filterbar__primary", "min-width: 576px");
  expect(wrap?.props.get("display")?.value).toBe("contents");
  expect(rule(".kapi .kapi-filterbar--wrap .kapi-filterbar__primary")?.context).toContain("min-width: 576px");
  // Unchanged: the row may wrap, and its lines stack from the top.
  expect(rule(".kapi .kapi-filterbar__main")?.props.get("flex-wrap")?.value).toBe("wrap");
  expect(rule(".kapi .kapi-filterbar__main")?.props.get("align-content")?.value).toBe("flex-start");
});

it("the tight basis the component counts with is the one of the CSS", () => {
  // Before wrapping, the bar checks whether the row fits with the search at its tight minimum.
  const tight = rule(".kapi .kapi-filterbar--tight .kapi-filterbar__search");
  const tsx = readFileSync(join(SRC, "components/inputs/KapiFilterBar.tsx"), "utf8");
  const rem = /FILTER_BAR_TIGHT_SEARCH_REM = (\d+);/.exec(tsx)?.[1];
  expect(tight?.props.get("flex-basis")?.value).toBe(`${rem}rem`);
  // A row that wraps anyway keeps the search at its readable minimum.
  expect(rule(".kapi .kapi-filterbar--wrap .kapi-filterbar__search")).toBeUndefined();
});
