import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * El área con scroll de la tabla no reserva el carril de la barra cuando no desborda (una franja de
 * 10px vacía en toda tabla corta), y `is-shrink` ajusta una columna a su contenido. jsdom no aplica
 * CSS: la regla se mira en la fuente.
 */
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiTable.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

describe("KapiTable.css", () => {
  it("no fija scrollbar-gutter: stable en el área con scroll", () => {
    expect(css).not.toMatch(/scrollbar-gutter:\s*stable/);
  });

  it("is-shrink: ancho mínimo y sin partir líneas", () => {
    const regla = /\.kapi \.kapi-table2 :is\(th, td\)\.is-shrink\s*\{([^}]*)\}/.exec(css)?.[1];
    expect(regla).toMatch(/width:\s*1%/);
    expect(regla).toMatch(/white-space:\s*nowrap/);
  });
});
