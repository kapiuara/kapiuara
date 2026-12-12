import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Table cells are `nowrap`, so a long text column pushes the table wider than its box. `wrap` lets
 * one column break lines without taking all the spare width (that is `flex`), `tight` trims the
 * inline padding of an icon column, and `secondary` stacks a muted second line. jsdom does not
 * apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8"));
const find = (end: string) => rules.find((r) => r.selector.endsWith(end));

it("a wrap column breaks lines and never splits a word to shrink further", () => {
  const wrap = find(":is(th, td).is-wrap");
  expect(wrap?.props.get("white-space")?.value).toBe("normal");
  expect(wrap?.props.get("overflow-wrap")?.value).toBe("break-word");
});

it("a tight column trims its inline padding", () => {
  expect(find(":is(th, td).is-tight")?.props.has("padding-inline")).toBe(true);
});

it("a two-line cell stacks its lines and mutes the second", () => {
  expect(find(".kapi-cell-stack")?.props.get("flex-direction")?.value).toBe("column");
  const sub = find(".kapi-cell-stack__sub");
  expect(sub?.props.has("color")).toBe(true);
  expect(sub?.props.has("font-size")).toBe(true);
});
