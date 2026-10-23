import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Read from disk: vitest strips CSS imports (even ?raw) to an empty string.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "kapi.css"), "utf8");

/** Body of the first block whose selector is exactly `selector` (no nested braces in token blocks). */
const block = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing block ${selector}`);
  return css.slice(start, css.indexOf("}", start));
};

const tokenValue = (body: string, name: string): string | undefined =>
  new RegExp(`${name}:\\s*([^;]+);`).exec(body)?.[1]?.trim();

const DERIVED = ["--kapi-primary-ink", "--kapi-primary-soft", "--kapi-primary-border"];
const TINTED_SHADOWS = [
  "--kapi-shadow-primary",
  "--kapi-shadow-primary-hover",
  "--kapi-shadow-fab",
  "--kapi-shadow-fab-main",
  "--kapi-shadow-shape"
];

describe("primary-derived tokens follow --kapi-primary", () => {
  it.each([
    ["light", ".kapi"],
    ["dark", '.kapi[data-theme="dark"]']
  ])("%s: ink/soft/border are color-mix of the primary", (_theme, selector) => {
    const body = block(selector);
    for (const name of DERIVED) {
      expect(tokenValue(body, name), name).toMatch(/^color-mix\(in (srgb|oklab), var\(--kapi-primary\) \d+%/);
    }
  });

  it("light: primary-tinted shadows mix the primary instead of a fixed violet", () => {
    const body = block(".kapi");
    for (const name of TINTED_SHADOWS) {
      const value = tokenValue(body, name) ?? "";
      expect(value, name).toContain("var(--kapi-primary)");
      expect(value, name).not.toMatch(/rgba\(84, 87, 224/);
    }
  });
});
