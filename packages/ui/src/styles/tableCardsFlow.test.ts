import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A `fill` table keeps the page still and scrolls its rows inside. On a phone, with `mobileCards`,
 * that inner area is what is left under the filters: measured in a real app at 390px, 177px of
 * height for 9,116px of cards, so one card was visible at a time inside a second scroll. In card
 * mode on a phone the table takes its natural height and the page scrolls instead. jsdom does not
 * apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8"));
const SHELL = ".kapi-table-shell--cards.kapi-table-shell--fill";

it("a fill table in card mode flows with the page on a phone", () => {
  const shell = rules.find((r) => r.selector.endsWith(SHELL) && r.props.has("height"));
  expect(shell?.context).toContain("max-width: 575px");
  expect(shell?.props.get("height")?.value).toBe("auto");
  expect(shell?.props.get("overflow")?.value).toBe("visible");
  const wrap = rules.find(
    (r) => r.selector.endsWith(`${SHELL} > .kapi-tablewrap`) && r.context.includes("575px")
  );
  expect(wrap?.props.get("overflow")?.value).toBe("visible");
  expect(wrap?.props.get("flex")?.value).toBe("none");
});
