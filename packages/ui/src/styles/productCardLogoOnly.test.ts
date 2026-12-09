import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * `KapiProductCard` paints its media on `--kapi-surface`, a step between the page and the card: next
 * to the white body it reads as a recessed panel. With `logoOnly` there is no body, so the media IS
 * the tile, and `--kapi-surface` (60 % page colour) made the whole tile look see-through on a warm
 * or tinted page. There the media takes the card colour; the media variable still wins. jsdom does
 * not apply CSS: the source is checked.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/layout/KapiProductCard.css"), "utf8"));
const declared = (selector: string, prop: string) =>
  rules.find((r) => r.selector === selector)?.props.get(prop)?.value;

describe("KapiProductCard: media surface", () => {
  it("keeps the recessed surface when the tile has a body", () => {
    expect(declared(".kapi .kapi-productcard__media", "background")).toBe(
      "var(--kapi-productcard-media-bg, var(--kapi-surface))"
    );
  });

  it("paints the logo-only media with the card colour, overridable by the media variable", () => {
    expect(declared(".kapi .kapi-productcard--logo-only > .kapi-productcard__media", "background")).toBe(
      "var(--kapi-productcard-media-bg, var(--kapi-card))"
    );
  });
});
