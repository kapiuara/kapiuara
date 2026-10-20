import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Read from disk: vitest strips CSS imports (even ?raw) to an empty string.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "suave.css"), "utf8");

/** Body of the first block whose selector is exactly `selector` (no nested braces in token blocks). */
const block = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing block ${selector}`);
  return css.slice(start, css.indexOf("}", start));
};

const tokenValue = (body: string, name: string): string | undefined =>
  new RegExp(`${name}:\\s*([^;]+);`).exec(body)?.[1]?.trim();

const DERIVED = ["--capy-primary-ink", "--capy-primary-soft", "--capy-primary-border"];
const TINTED_SHADOWS = [
  "--capy-shadow-primary",
  "--capy-shadow-primary-hover",
  "--capy-shadow-fab",
  "--capy-shadow-fab-main",
  "--capy-shadow-shape"
];

describe("primary-derived tokens follow --capy-primary", () => {
  it.each([
    ["light", ".capy-suave"],
    ["dark", '.capy-suave[data-theme="dark"]']
  ])("%s: ink/soft/border are color-mix of the primary", (_theme, selector) => {
    const body = block(selector);
    for (const name of DERIVED) {
      expect(tokenValue(body, name), name).toMatch(/^color-mix\(in (srgb|oklab), var\(--capy-primary\) \d+%/);
    }
  });

  it("light: primary-tinted shadows mix the primary instead of a fixed violet", () => {
    const body = block(".capy-suave");
    for (const name of TINTED_SHADOWS) {
      const value = tokenValue(body, name) ?? "";
      expect(value, name).toContain("var(--capy-primary)");
      expect(value, name).not.toMatch(/rgba\(84, 87, 224/);
    }
  });
});
