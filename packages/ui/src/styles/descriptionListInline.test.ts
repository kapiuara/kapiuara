import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * `KapiDescriptionList inline` puts the label at the start and the value at the end of each row.
 * At full card width the eye has to cross the whole card to pair them, so the list carries a
 * sensible default width; an app frees it with `--kapi-dl-inline-max: none`. jsdom applies no CSS,
 * so the rule is checked in the source.
 */
const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "components", "display", "display.css"),
  "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

describe("KapiDescriptionList inline", () => {
  it("has a default max width from a component variable", () => {
    const at = css.indexOf(".kapi-dl--inline {");
    const rule = css.slice(at, css.indexOf("}", at));
    expect(rule).toContain("max-inline-size: var(--kapi-dl-inline-max, 32rem)");
  });
});
