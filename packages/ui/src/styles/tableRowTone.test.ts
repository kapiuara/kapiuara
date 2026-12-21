import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Row tones paint the row's own cells and must beat the zebra (0,3,2) and the plain zebra (0,4,2, by
 * order); the total row is bold and must beat `cellWeight`/`weight` (up to 0,3,3). The indent grows the
 * start padding per level. jsdom does not apply CSS, so the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8"));
const find = (selector: string) => rules.find((r) => r.selector === selector);

it("each tone paints the row cells with its soft background", () => {
  for (const [tone, token] of [
    ["neutral", "var(--kapi-neutral-bg)"],
    ["primary", "var(--kapi-primary-soft)"],
    ["info", "var(--kapi-info-bg)"],
    ["success", "var(--kapi-success-bg)"],
    ["warning", "var(--kapi-warning-bg)"],
    ["danger", "var(--kapi-danger-bg)"]
  ]) {
    const rule = find(`.kapi .kapi-table2 > tbody > tr.kapi-row--${tone}:not(.is-selected) > :is(td, th)`);
    expect(rule?.props.get("background")?.value, tone).toBe(token);
  }
});

it("the total row is bold above any cell weight and separated by a line", () => {
  const rule = find(".kapi .kapi-table2 > tbody > tr.kapi-row--total:not(.kapi-subrow) > :is(td, th)");
  expect(rule?.props.get("font-weight")?.value).toBe("700");
  expect(rule?.props.get("border-top")?.value).toContain("var(--kapi-divider)");
});

it("an indented cell adds one step of start padding per level", () => {
  const rule = find(".kapi .kapi-table2 > tbody > tr > td.is-indented");
  expect(rule?.props.get("padding-inline-start")?.value).toContain("var(--kapi-cell-indent");
});
