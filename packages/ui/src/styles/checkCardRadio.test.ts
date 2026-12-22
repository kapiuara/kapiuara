import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * The radio box of a check card is restyled in KapiCheckCard.css, which loads after kapi.css with the
 * same specificity as `.kapi-checkcard input:checked`: without its own checked rule the background went
 * back to the card and the light dot was invisible. jsdom does not apply CSS, so the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiCheckCard.css"), "utf8"));
const find = (selector: string) => rules.find((r) => r.selector === selector);

it("a checked radio check card fills with the primary color after its base rule", () => {
  const base = rules.findIndex((r) => r.selector === '.kapi .kapi-checkcard input[type="radio"]');
  const checked = find('.kapi .kapi-checkcard input[type="radio"]:checked');
  expect(checked?.props.get("background")?.value).toBe("var(--kapi-primary)");
  expect(checked?.props.get("border-color")?.value).toBe("var(--kapi-primary)");
  expect(rules.indexOf(checked!)).toBeGreaterThan(base);
  expect(base).toBeGreaterThanOrEqual(0);
});
