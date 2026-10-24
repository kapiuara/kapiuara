import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Los tokens son de @kapiuara/tokens, no de kapi.css: se leen del paquete (resuelto por su
// export map) para testear la fuente de verdad y no una copia. Desde disco porque vitest
// vacía los imports de CSS, incluso con ?raw.
const require = createRequire(import.meta.url);
const tokensCss = readFileSync(require.resolve("@kapiuara/tokens/tokens.css"), "utf8");
const kapiCss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "kapi.css"), "utf8");

/** Body of the first block whose selector is exactly `selector` (no nested braces in token blocks). */
const block = (selector: string): string => {
  const start = tokensCss.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing block ${selector}`);
  return tokensCss.slice(start, tokensCss.indexOf("}", start));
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

describe("kapi.css consumes the tokens instead of redefining them", () => {
  it("imports @kapiuara/tokens", () => {
    expect(kapiCss).toContain('@import "@kapiuara/tokens/tokens.css";');
  });

  it("declares no global token in its own .kapi block", () => {
    // Where a duplicated token block would reappear: the direct declarations of `.kapi {`,
    // before its first nested rule. Los `--kapi-*` locales dentro de un componente son otra cosa.
    const start = kapiCss.indexOf(".kapi {");
    expect(start, "kapi.css lost its .kapi block").toBeGreaterThan(-1);
    const body = kapiCss.slice(start, kapiCss.indexOf("{", kapiCss.indexOf("{", start) + 1));
    expect(body).not.toMatch(/--kapi-[a-z0-9-]+:/);
  });

  it("declares no dark theme block of its own", () => {
    expect(kapiCss).not.toContain('.kapi[data-theme="dark"] {');
  });
});
