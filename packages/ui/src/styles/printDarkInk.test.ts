import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Impresión en tema oscuro. La tinta negra estaba sólo dentro de `kapi-prose`: la cabecera de un
 * documento (fuera de la prosa, dentro del marco) salía con la tinta clara del tema oscuro sobre el
 * papel blanco. La regla vive en la raíz y reasigna los tokens; jsdom no aplica `@media print`, así
 * que se mira en la fuente.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(AQUI, "..", "components", "layout", "KapiRoot.css"), "utf8");
const bloque = css.slice(css.indexOf("@media print"));
const tokensOscuros = readFileSync(join(AQUI, "..", "..", "..", "tokens", "tokens.css"), "utf8");

describe("impresión en tema oscuro", () => {
  it("la raíz oscura imprime con tinta negra y superficies blancas", () => {
    expect(bloque).toMatch(/\.kapi\[data-theme="dark"\] \{/);
    for (const t of ["ink", "ink-2", "ink-3", "muted", "muted-2"]) {
      expect(bloque).toMatch(new RegExp(`--kapi-${t}: #000 !important;`));
    }
    for (const t of ["bg", "card", "surface"]) {
      expect(bloque).toMatch(new RegExp(`--kapi-${t}: #fff !important;`));
    }
  });

  it("cada tinta de tono (-fg) que cambia con el tema también pasa a negro", () => {
    const oscuro = tokensOscuros.slice(tokensOscuros.indexOf('.kapi[data-theme="dark"] {'));
    const fgs = [...oscuro.matchAll(/^\s*(--kapi-[a-z]+-fg):/gm)].map((m) => m[1]);
    expect(fgs.length).toBeGreaterThan(4);
    for (const fg of fgs) expect(bloque, fg).toMatch(new RegExp(`${fg}: #000 !important;`));
  });
});
