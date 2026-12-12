import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * In a sortable header the padding lives in the sort button, not in the cell. `tight` trimmed the
 * cell and left the button at 18px per side, so a sortable tight column still cost its label plus
 * about 60px. jsdom does not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8"));

it("a tight sortable header trims its sort button too", () => {
  const rule = rules.find((r) => r.selector.endsWith("th.is-tight .kapi-thsort"));
  expect(rule?.props.get("padding-inline")?.value).toBe("var(--kapi-space-4)");
});
