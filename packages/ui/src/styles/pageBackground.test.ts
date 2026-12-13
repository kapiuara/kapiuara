import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens, tokensDark } from "@kapiuara/tokens";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

// El `<html>` se pinta con el fondo del tema antes de que monte la app (sin destello blanco). Las
// reglas viven en tokens.css, al lado de los tokens, y repiten `--kapi-bg` porque desde `html` no se
// puede leer una variable declarada en `.kapi`: este test es el que impide que se separen.
const here = dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(join(here, "../../../tokens/tokens.css"), "utf8");

type Rule = { selector: string; props: Map<string, { value: string }>; context: string };
const rules = parseRules(tokensCss) as Rule[];

const decl = (selector: string, prop: string, context = ""): string | undefined =>
  rules
    .filter((r) => r.selector === selector && r.context === context)
    .map((r) => r.props.get(prop)?.value)
    .filter(Boolean)
    .pop();

// El espejo TS sale de los bloques `.kapi` / `.kapi[data-theme="dark"]` de la misma hoja.
const LIGHT_BG = tokens["--kapi-bg"];
const DARK_BG = tokensDark["--kapi-bg"];

describe("fondo de la página antes de montar", () => {
  it("los tokens de referencia existen y son distintos", () => {
    expect(LIGHT_BG).toBeTruthy();
    expect(DARK_BG).toBeTruthy();
    expect(LIGHT_BG).not.toBe(DARK_BG);
  });

  it("claro por defecto: `html[data-theme]` lleva el fondo claro de la raíz", () => {
    expect(decl(":where(html[data-theme])", "background-color")).toBe(LIGHT_BG);
    expect(decl(":where(html[data-theme])", "color-scheme")).toBe("light");
  });

  it('oscuro con `html[data-theme="dark"]`', () => {
    expect(decl(':where(html[data-theme="dark"])', "background-color")).toBe(DARK_BG);
    expect(decl(':where(html[data-theme="dark"])', "color-scheme")).toBe("dark");
  });

  it("`system` sigue a `prefers-color-scheme: dark`", () => {
    const media = "@media (prefers-color-scheme: dark)";
    expect(decl(':where(html[data-theme="system"])', "background-color", media)).toBe(DARK_BG);
    expect(decl(':where(html[data-theme="system"])', "color-scheme", media)).toBe("dark");
  });

  it("no toca un `<html>` sin `data-theme` (una isla no le pinta el fondo a su host)", () => {
    const bare = rules.filter((r) => /^(html|:root)$/.test(r.selector));
    expect(bare).toEqual([]);
  });

  it("el oscuro va después del claro (misma especificidad: decide el orden)", () => {
    const order = rules.map((r) => r.selector);
    expect(order.indexOf(':where(html[data-theme="dark"])')).toBeGreaterThan(
      order.indexOf(":where(html[data-theme])")
    );
  });

  it("especificidad cero: el fondo de página que pinta la app le gana siempre", () => {
    const pagina = rules.filter((r) => r.selector.includes("html[data-theme"));
    expect(pagina.length).toBeGreaterThan(0);
    for (const r of pagina) expect(r.selector).toMatch(/^:where\(html\[data-theme[^\]]*\]\)$/);
  });
});
