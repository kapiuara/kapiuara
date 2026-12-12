import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A wrapping flex row breaks lines by each item's BASIS, before anything shrinks. With a 14rem
 * search basis, a bar with three chips, «More filters» and one action did not fit a 940px content
 * area by a few pixels, and the action dropped alone onto a second row while the search stayed
 * wide. The search asks for a small basis and grows into the spare width instead, so it is the one
 * that yields. jsdom does not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiFilterBar.css"), "utf8"));
const search = rules.find((r) => r.selector.endsWith(".kapi-filterbar__search") && r.context === "");

it("the search yields width before the actions wrap", () => {
  expect(search?.props.get("flex")?.value).toBe("1 1 9rem");
});

it("the search still stops growing at a readable width", () => {
  expect(search?.props.get("max-width")?.value).toBe("22rem");
});
