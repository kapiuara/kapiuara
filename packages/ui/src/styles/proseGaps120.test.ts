import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Huecos de `prose.css` que una wiki tapaba con CSS propio: listas de tareas, alineación por columna
 * de las tablas de Markdown, el ritmo de un bloque que no es Markdown, los márgenes dentro de un
 * contenedor anidado y la tinta negra en papel para lo que tiene color propio. jsdom no aplica CSS:
 * la regla se mira en la fuente.
 */
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "prose.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);
const regla = (selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  expect(at, `falta ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

describe("prose.css: huecos de 1.2.0", () => {
  it("lista de tareas: la casilla hace de viñeta, por estructura y sin clase", () => {
    expect(regla('.kapi .kapi-prose li:has(> input[type="checkbox"]:first-child)')).toMatch(
      /list-style:\s*none/
    );
    expect(regla('.kapi .kapi-prose li > input[type="checkbox"]:first-child')).toMatch(
      /accent-color:\s*var\(--kapi-primary\)/
    );
  });

  it("alineación por columna desde el atributo align; a la derecha, cifras tabulares", () => {
    expect(regla('.kapi .kapi-prose :is(th, td)[align="center"]')).toMatch(/text-align:\s*center/);
    const derecha = regla('.kapi .kapi-prose :is(th, td)[align="right"]');
    expect(derecha).toMatch(/text-align:\s*end/);
    expect(derecha).toMatch(/tabular-nums/);
  });

  it("un bloque que no es Markdown lleva el margen de un párrafo; adentro, sin margen en los bordes", () => {
    expect(regla(".kapi .kapi-prose > :is(div, section, article, aside, details, nav)")).toMatch(
      /margin-block:\s*0 1\.15em/
    );
    expect(css).toMatch(/\[role="tabpanel"\]\) > :first-child\s*\{\s*margin-top:\s*0/);
    expect(css).toMatch(/\[role="tabpanel"\]\) > :last-child\s*\{\s*margin-bottom:\s*0/);
  });

  it("--ruled subraya cada h2 y esconde el hr pegado a uno", () => {
    expect(regla(".kapi .kapi-prose--ruled h2")).toMatch(/border-bottom:\s*1px solid var\(--kapi-line\)/);
    expect(regla(".kapi .kapi-prose--ruled hr:has(+ h2)")).toMatch(/display:\s*none/);
  });

  it("en papel, todo lo de adentro va en tinta negra y sin fondo (también en tema oscuro)", () => {
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toMatch(
      /\.kapi \.kapi-prose \*,\s*\.kapi \.kapi-prose \*::before\s*\{\s*color:\s*#000 !important;\s*background-color:\s*transparent !important/
    );
  });
});
