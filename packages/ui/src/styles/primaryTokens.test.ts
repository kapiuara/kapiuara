import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor } from "../hooks/colorLogic";

// Los tokens son de @kapiuara/tokens, no de kapi.css: se leen del paquete (resuelto por su
// export map) para testear la fuente de verdad y no una copia. Desde disco porque vitest
// vacía los imports de CSS, incluso con ?raw. Dónde viven los tokens: tokensSource.test.ts.
const require = createRequire(import.meta.url);
const tokensCss = readFileSync(require.resolve("@kapiuara/tokens/tokens.css"), "utf8");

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

  /*
   * El contraste que el comentario de los tokens PROMETE, fijado. Antes esos números estaban sólo
   * en prosa, y la prosa ya se había contradicho una vez: el comentario del bloque oscuro decía
   * 5,40 (resuelto por contraste) cuando el valor se había resuelto igualando la L OKLab y daba
   * 5,31. Un número documentado que nada mide se desincroniza del primer cambio.
   */
  it.each([
    ["claro: blanco sobre el primario (botón sólido)", ".kapi", "#ffffff", 5.5],
    ["claro: el primario sobre el fondo de la página", ".kapi", "#f4f2fb", 4.96],
    ["oscuro: el primario sobre la card", '.kapi[data-theme="dark"]', "#1e1b2b", 5.31]
  ])("%s", (_caso, selector, contra, esperado) => {
    const primary = parseColor(tokenValue(block(selector), "--kapi-primary") ?? "");
    const otro = parseColor(contra as string);
    expect(primary).not.toBeNull();
    expect(contrastRatio(primary!, otro!)).toBeCloseTo(esperado as number, 1);
  });

  it("light: primary-tinted shadows mix the primary instead of a fixed violet", () => {
    const body = block(".kapi");
    for (const name of TINTED_SHADOWS) {
      const value = tokenValue(body, name) ?? "";
      expect(value, name).toContain("var(--kapi-primary)");
      expect(value, name).not.toMatch(/rgba\(108, 79, 223/);
    }
  });
});
