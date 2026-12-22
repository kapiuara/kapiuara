import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Table cells are `nowrap` and the property is inherited: inside an empty table the description of a
 * `KapiEmpty` kept a single line, overflowed its own max width to one side and looked off-center
 * (134px in a 998px table, measured in Chrome). jsdom does not apply CSS: the source is checked, and
 * the demo route `overlays/empty` covers the pixels.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

it("an empty state breaks its lines even inside a nowrap table cell", () => {
  const rules = parseRules(readFileSync(join(SRC, "components/feedback/KapiEmpty.css"), "utf8"));
  const empty = rules.find((r) => r.selector.endsWith(".kapi-empty"));
  expect(empty?.props.get("white-space")?.value).toBe("normal");
});
