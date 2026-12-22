import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * The tab strip scrolls sideways (`overflow-x: auto`), and an element with a non-visible overflow
 * has `min-height: 0` as a flex item. Inside a column that is short on height (a filled stack above
 * a long table drawn as cards on a phone) the strip collapsed to its own padding, 8px tall, and the
 * tabs could not be tapped. The strip must not give up height. jsdom does not apply CSS: the source
 * is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/navigation/KapiTabs.css"), "utf8"));

it("the tab strip does not shrink inside a flex column", () => {
  const strip = rules.find((r) => r.selector.endsWith(".kapi-tabs"));
  expect(strip?.props.get("overflow-x")?.value).toBe("auto");
  expect(strip?.props.get("flex-shrink")?.value).toBe("0");
});
