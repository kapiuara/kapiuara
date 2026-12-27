import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * 2.29.1: on a phone the last card of a long page sat flush against the bottom bar (the rail), with
 * no space between them. The app wraps every screen in `KapiStack fill`, and the fill stack is
 * `flex: 1; min-height: 0`, so it shrinks to the height of the scrolling content and the cards
 * OVERFLOW it. The scroller's `padding-bottom` goes after the stack's box, not after what overflows
 * it, so the end of the page landed exactly on the bar. Measured in Chromium at 390×844 (demo, the
 * cards page wrapped in a fill stack): −0.4px between the last card and the bar; 13.6px without the
 * stack. The same happens on a desktop against the bottom edge of the content.
 *
 * `min-height: 0` stays: raising it to `auto` made the stack grow with a child of its own that
 * scrolls (`flex: 1; min-height: 0`; measured 3092px instead of the screen height). Instead a 1px
 * marker goes after the last child and takes NO room: its `margin-top` gives back its 1px and the
 * stack `gap` before it, so a child that fills measures exactly what it did. It is in-flow and shifted
 * down by `position: relative`, which does count for what scrolls: what overflows ends 12px before
 * the edge. jsdom does not lay out, so the rule is pinned in the source; measured in Chromium.
 */
const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../components/layout/layout-primitives.css"),
  "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

const rule = (selector: string) =>
  [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].find(
    ([, sel]) => (sel ?? "").trim().replace(/\s+/g, " ") === selector
  )?.[2];

describe("a fill stack without a child that fills does not overflow the end of the page", () => {
  it("still shrinks (min-height: 0) so a fill table inside can scroll on its own", () => {
    expect(rule(".kapi-stackx--fill")).toMatch(/min-height:\s*var\(--kapi-stackx-reach, 0\);/);
  });

  it("ends with an in-flow marker shifted down that takes no room", () => {
    const body = rule(".kapi-stackx--fill::after");
    expect(body).toMatch(/content:\s*"";/);
    expect(body).toMatch(/flex:\s*none;/);
    expect(body).toMatch(/position:\s*relative;/);
    // The shift is published by the scroller that knows its padding; without it, nothing moves.
    expect(body).toMatch(/top:\s*var\(--kapi-fill-end, 0px\);/);
    expect(body).toMatch(/height:\s*1px;/);
    // Gives back its own 1px AND the gap the stack puts before it: net zero.
    expect(body).toMatch(/margin-top:\s*calc\(-1px - var\(--kapi-stackx-gap\)\);/);
  });

  it("the stack's gap and every density go through the inherited mirror the marker reads", () => {
    expect(rule(".kapi-stackx")).toMatch(/gap:\s*var\(--kapi-stackx-gap\);/);
    expect(rule(".kapi-stackx.kapi-stackx--none")).toMatch(/--kapi-stackx-gap:\s*0px;/);
    expect(rule(".kapi-stackx.kapi-stackx--compact")).toMatch(/--kapi-stackx-gap:/);
    expect(rule(".kapi-stackx.kapi-stackx--relaxed")).toMatch(/--kapi-stackx-gap:/);
  });

  // Verifier, 2.29.1: a fixed 12px shift gave `KapiAppFrame contentPadding={0}` + `KapiTable fill`
  // 12px of scroll on a page that did not overflow (measured in Chromium: 12px with 0 padding, 4px
  // with 8px). The shift can never exceed the scroller's own bottom padding.
  it("KapiAppFrame caps the shift at its content padding, so contentPadding={0} shifts nothing", () => {
    const frame = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../components/layout/KapiAppFrame.css"),
      "utf8"
    );
    expect(frame.replace(/\s+/g, " ")).toContain(
      "--kapi-fill-end: min(var(--kapi-space-6), var(--kapi-frame-pad, var(--kapi-space-8)));"
    );
  });

  it("KapiShell publishes 12px, under its smallest content padding (14px)", () => {
    const shell = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../components/layout/KapiShell.css"),
      "utf8"
    );
    expect(shell.replace(/\s+/g, " ")).toContain(
      ".kapi > .kapi-content { --kapi-fill-end: var(--kapi-space-6); }"
    );
  });
});
