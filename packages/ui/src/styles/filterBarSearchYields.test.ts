import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A wrapping flex row breaks lines by each item's BASIS, before anything shrinks. The 2.20.0 rule:
 * the search basis IS its minimum (enough for a long placeholder; a 9rem basis cut «Buscar docente
 * (ap»), and the component measures the row with that minimum reserved, moving the filters that
 * do not fit behind «Más filtros» (`filterBarLogic.ts`), so the actions never drop alone onto a
 * second row. `KapiFilterBar.tsx` reads this same basis to reserve the room: they must agree.
 * jsdom does not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiFilterBar.css"), "utf8"));
const search = rules.find((r) => r.selector.endsWith(".kapi-filterbar__search") && r.context === "");

it("the search basis is its readable minimum, and it never gets narrower", () => {
  expect(search?.props.get("flex")?.value).toBe("1 1 16rem");
  expect(search?.props.get("min-width")?.value).toBe("min(100%, 16rem)");
});

it("the search still stops growing at a readable width", () => {
  expect(search?.props.get("max-width")?.value).toBe("40rem");
});

it("the component reserves the search by its basis", () => {
  const tsx = readFileSync(join(SRC, "components/inputs/KapiFilterBar.tsx"), "utf8");
  expect(tsx).toContain("computedStyleOf(search).flexBasis");
});
