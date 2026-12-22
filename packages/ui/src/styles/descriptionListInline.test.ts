import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * `KapiDescriptionList inline` reads the width of its container. Narrow (a side panel): label at
 * the start, value at the end, like an order summary. Wide: a label column of fixed width and the
 * value right next to it, so a full-width card has no blank half and no label/value pair ends up
 * at opposite edges (a 32rem cap tried before left the right side empty). jsdom applies no CSS,
 * so the rules are checked in the source.
 */
const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "components", "display", "KapiDescriptionList.css"),
  "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

const flat = css.replace(/\s+/g, " ");
const rule = (selector: string) => {
  const at = flat.indexOf(`${selector} {`);
  return at === -1 ? "" : flat.slice(at, flat.indexOf("}", at));
};

describe("KapiDescriptionList inline", () => {
  it("is a size container and has no width cap", () => {
    expect(rule(".kapi-dl--inline")).toContain("container-type: inline-size");
    expect(flat).not.toContain("--kapi-dl-inline-max");
  });

  it("from 32rem: fixed label column and the value next to it", () => {
    const wide = flat.slice(flat.indexOf("@container (min-width: 32rem)"));
    expect(wide).toContain("grid-template-columns: var(--kapi-dl-label-w, minmax(8rem, 30%)) minmax(0, 1fr)");
    expect(wide).toContain("text-align: start");
  });
});
