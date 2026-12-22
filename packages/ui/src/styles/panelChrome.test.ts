import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Two CSS defects jsdom cannot see (it applies no styles), so they are checked in the source.
 *
 * 1. KapiAccordion clips its items with a rounded `overflow: hidden` container, but the triggers
 *    were square: the inset focus ring followed the square trigger and the container cut its
 *    corners off. The first trigger (and the last one while closed) takes the container's radius.
 * 2. KapiAppFrame `layout="fixed"` with `panelWidth` narrowed the slot's box to the panel width,
 *    but the slot's inner column kept `--kapi-ctxslot-w` (258px): the collapse button landed in
 *    the clipped overflow, on top of the panel border.
 */
const COMPONENTS = join(dirname(fileURLToPath(import.meta.url)), "..", "components");
const read = (...p: string[]) =>
  readFileSync(join(COMPONENTS, ...p), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ");
const body = (css: string, selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at === -1 ? undefined : css.slice(at, css.indexOf("}", at));
};

describe("KapiAccordion focus ring follows the rounded container", () => {
  const css = read("navigation", "KapiAccordion.css");

  it("the container radius is a component variable", () => {
    expect(body(css, ".kapi-accordion")).toContain(
      "border-radius: var(--kapi-accordion-radius, var(--kapi-radius-xl))"
    );
  });

  it("the first trigger rounds its top corners and the last closed one its bottom corners", () => {
    const top = body(
      css,
      ".kapi-accordion__item:first-child > .kapi-accordion__heading .kapi-accordion__trigger"
    );
    expect(top).toMatch(/border-start-start-radius:/);
    expect(top).toMatch(/border-start-end-radius:/);
    const bottom = body(
      css,
      ".kapi-accordion__item:last-child:not(.kapi-accordion__item--open) > .kapi-accordion__heading .kapi-accordion__trigger"
    );
    expect(bottom).toMatch(/border-end-start-radius:/);
    expect(bottom).toMatch(/border-end-end-radius:/);
  });
});

describe("KapiAppFrame fixed panel width reaches the slot's inner column", () => {
  it("a fixed frame with panelWidth sets --kapi-ctxslot-w on its slot", () => {
    const css = read("layout", "KapiAppFrame.css");
    expect(body(css, ".kapi .kapi-frame--panel-ancho > .kapi-frame__body > .kapi-ctxslot")).toContain(
      "--kapi-ctxslot-w: var(--kapi-frame-panel)"
    );
  });
});
