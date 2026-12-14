import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// 2.29.1: the owner typed one letter into the search of a filter bar and the box grew from 33px to
// 36px, taller than the select beside it. The clear × that appears with a value was taller than the
// line of text, so it pushed the box. Measured in Chromium (demo, Inputs › Selects): KapiSearchChip
// 33→36 at every width and density; KapiSelect `size="xs"` 24→30, and in compact `sm` 28→30.
//
// jsdom does not lay out, so the rule is pinned in the CSS source: every clear-like button that sits
// inside a content-sized control declares its size in ONE local variable and cancels it with a negative
// `margin-block` of half of it. That way the button adds nothing to the line box (it stays centered by
// the box's `align-items: center`), and the control is exactly as tall empty as with a value, at every
// size, density and pointer. Where the control has a token height, the button is also capped by it,
// so it never pokes out of the border either.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");

/** Bodies of every rule whose selector list contains `selector` exactly, in source order. */
const ruleBody = (css: string, selector: string): string => {
  const bodies = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) =>
      m[1]!
        .split(",")
        .map((s) => s.trim())
        .includes(selector)
    )
    .map((m) => m[2]!);
  if (bodies.length === 0) throw new Error(`no rule for ${selector}`);
  return bodies.join(";");
};

/** The value that wins: the last declaration of `prop` across the rule bodies. */
const decl = (body: string, prop: string) =>
  [...body.matchAll(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+);`, "g"))].at(-1)?.[1]?.trim();

const CLEAR_BUTTONS = [
  {
    file: "components/inputs/KapiSearchChip.css",
    selector: ".kapi-searchchip__clear",
    size: "--kapi-searchchip-clear"
  },
  { file: "components/inputs/KapiSelect.css", selector: ".kapisel__clear", size: "--kapisel-clear" }
] as const;

describe("clear buttons do not grow their control", () => {
  it.each(CLEAR_BUTTONS)("$selector takes no height from the line ($file)", ({ file, selector, size }) => {
    const body = ruleBody(read(file), selector);
    expect(decl(body, size), `${selector} declares its size in ${size}`).toBeDefined();
    expect(decl(body, "width")).toBe(`var(${size})`);
    expect(decl(body, "height")).toBe(`var(${size})`);
    expect(decl(body, "margin-block")).toBe(`calc(-0.5 * var(${size}))`);
  });

  it("the select's clear is capped by the control's token height (minus its 1.5px borders)", () => {
    const body = ruleBody(read("components/inputs/KapiSelect.css"), ".kapisel__clear");
    expect(decl(body, "--kapisel-clear")).toBe("min(24px, calc(var(--kapisel-h) - 3px))");
  });

  // KapiInput needs no recipe and measured equal (Chromium, every size and density): its box has a
  // FIXED token `height` per size, not a `min-height`, so nothing inside can stretch it. Pinned here
  // so that turning it into a `min-height` brings the defect back in red, not in a screenshot.
  it.each([
    [".kapi-inputbox", "var(--kapi-ctl-h)"],
    [".kapi-inputbox--xs", "var(--kapi-ctl-h-xs)"],
    [".kapi-inputbox--sm", "var(--kapi-ctl-h-sm)"],
    [".kapi-inputbox--lg", "var(--kapi-ctl-h-lg)"],
    [".kapi-inputbox--xl", "var(--kapi-ctl-h-xl)"]
  ])("%s has a fixed token height, so its clear × cannot grow it", (selector, height) => {
    expect(decl(ruleBody(read("styles/kapi.css"), selector), "height")).toBe(height);
  });

  // Verifier, 2.29.1: capped by the control, the select's × draws at 21px in `xs` (17px compact).
  // It keeps that visual size, but an invisible centered area keeps the target at 24px or more.
  it("the select's clear keeps a hit area of at least 24px (WCAG 2.5.8)", () => {
    const css = read("components/inputs/KapiSelect.css");
    expect(decl(ruleBody(css, ".kapisel__clear"), "position")).toBe("relative");
    const area = ruleBody(css, ".kapisel__clear::before");
    expect(decl(area, "position")).toBe("absolute");
    // Per axis: offset = min(0, size/2 - 12px), so the area is max(size, 24px), centered.
    expect(decl(area, "inset")).toBe("min(0px, calc(50% - 12px))");
  });
});
