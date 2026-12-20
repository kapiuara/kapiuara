import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Body cells are semibold by default (`.kapi .kapi-table2 td`, specificity 0,2,1). `cellWeight` on the
 * table and `weight` on a column change it; the column must win over the table, and neither may touch
 * the footer (bold totals) or the header. jsdom does not apply CSS, so the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const WEIGHTS = { regular: "400", medium: "500", semibold: "600", bold: "700" } as const;

it("each weight has a table rule and a stronger column rule, scoped to body cells", () => {
  const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8"));
  for (const [name, value] of Object.entries(WEIGHTS)) {
    const table = rules.find((r) => r.selector === `.kapi .kapi-table2--weight-${name} > tbody > tr > td`);
    const column = rules.find((r) => r.selector === `.kapi .kapi-table2 > tbody > tr > td.is-weight-${name}`);
    expect(table?.props.get("font-weight")?.value, `table ${name}`).toBe(value);
    expect(column?.props.get("font-weight")?.value, `column ${name}`).toBe(value);
  }
});
