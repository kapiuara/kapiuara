import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A tab list that does not fit scrolls sideways (`overflow-x: auto`). A tab must never shrink to
 * make room: the touch floor (`min-width: var(--kapi-tap)`) replaces the content minimum, so a
 * shrinking tab got 44px wide while its text stayed at full width and ran over the next tab. Measured
 * in a real app on a 390px phone: seven tabs needing 421px squeezed into 358px. jsdom does not apply
 * CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/navigation/KapiTabs.css"), "utf8"));

it("a tab keeps its width and the list scrolls instead", () => {
  const tab = rules.find((r) => r.selector.endsWith(".kapi-tab") && r.props.has("white-space"));
  expect(tab?.props.get("flex-shrink")?.value).toBe("0");
});
