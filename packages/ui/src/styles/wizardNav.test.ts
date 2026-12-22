import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * `KapiWizard` can hide its left button (`hideCancel`, `hideBack`). The advance button must still
 * sit at the end of the bar: with `justify-content: space-between` a lone child goes to the start.
 * The last child pushes itself to the end instead, which also covers the two-button case. jsdom does
 * not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/navigation/KapiWizard.css"), "utf8"));

it("the advance button stays at the end of the wizard bar when the left button is hidden", () => {
  const last = rules.find((r) => /\.kapi-wz__nav\s*>\s*:last-child$/.test(r.selector));
  expect(last?.props.get("margin-inline-start")?.value).toBe("auto");
});
