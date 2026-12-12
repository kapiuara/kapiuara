import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A router link or a plain `<a>` inside a sentence ("Volvé a la lista") had no style of its own and
 * rendered in the browser's default blue, which in dark scheme is unreadable. An anchor WITHOUT a
 * class takes the theme's link ink; one with any class keeps whatever that class says. The rule
 * sits in `:where()` so its weight is `.kapi` alone and any app class beats it. jsdom does not apply
 * CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "styles/kapi.css"), "utf8"));
const plain = rules.find((r) => r.selector.endsWith(":where(a:not([class]))"));

it("a plain link takes the theme's link ink", () => {
  expect(plain?.props.get("color")?.value).toBe("var(--kapi-primary-ink)");
});

it("a plain link is underlined so it reads as a link inside a sentence", () => {
  expect(plain?.props.get("text-decoration-line")?.value).toBe("underline");
});
