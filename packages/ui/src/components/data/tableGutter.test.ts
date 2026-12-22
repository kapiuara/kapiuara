import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";

/*
 * El área con scroll de la tabla no reserva el carril de la barra cuando no desborda (una franja de
 * 10px vacía en toda tabla corta), y `is-shrink` ajusta una columna a su contenido. jsdom no aplica
 * CSS: la regla se mira en la fuente.
 *
 * Lo que se afirma como AUSENCIA se busca en todas las hojas de `src/`, con el anidado resuelto: las
 * reglas de la tabla salieron de `styles/kapi.css` a su hoja co-locada, y un «la base no lo tiene»
 * leído sólo en `kapi.css` pasaba en verde con la regla de vuelta en `KapiTable.css`.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const SRC = join(AQUI, "../..");
const css = readFileSync(join(AQUI, "KapiTable.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const hojasCss = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return hojasCss(p);
    return n.endsWith(".css") ? [p] : [];
  });
const REGLAS = hojasCss(SRC).flatMap((p) =>
  parseRules(readFileSync(p, "utf8")).map((regla) => ({ ...regla, archivo: p.slice(SRC.length + 1) }))
);

describe("KapiTable.css", () => {
  it("no fija scrollbar-gutter: stable en el área con scroll", () => {
    // El área con scroll sigue siendo `.kapi-tablewrap`: si se renombra, este test tiene que enterarse.
    const area = REGLAS.filter((r) => /\.kapi-tablewrap(?![\w-])/.test(r.selector));
    expect(area.find((r) => r.selector === ".kapi .kapi-tablewrap")?.props.get("overflow")?.value).toBe(
      "auto"
    );
    const conCarril = [...area, ...REGLAS.filter((r) => /\.kapi-table(2|-shell)(?![\w])/.test(r.selector))]
      .filter((r) => r.props.has("scrollbar-gutter"))
      .map((r) => `${r.archivo} · ${r.selector}`);
    expect(conCarril).toEqual([]);
    expect(css).not.toMatch(/scrollbar-gutter:\s*stable/);
  });

  it("is-shrink: ancho mínimo y sin partir líneas", () => {
    const regla = /\.kapi \.kapi-table2 :is\(th, td\)\.is-shrink\s*\{([^}]*)\}/.exec(css)?.[1];
    expect(regla).toMatch(/width:\s*1%/);
    expect(regla).toMatch(/white-space:\s*nowrap/);
  });
});

describe("columna de acciones: los KapiButton conservan su tono", () => {
  it("el aspecto de ícono apagado sólo toca botones sueltos, no `.kapi-btn`", () => {
    const apagado = REGLAS.find((r) => r.selector === ".kapi .kapi-actcol__in button:not(.kapi-btn)");
    expect(apagado?.archivo).toBe("components/data/KapiTable.css");
    expect(apagado?.props.get("color")?.value).toBe("var(--kapi-muted)");
    expect(apagado?.props.get("background")?.value).toBe("transparent");

    // Ninguna hoja le cambia el ASPECTO a todo `button` de la columna: eso pisaría el tono de un
    // `KapiButton`. El piso táctil de `touch.css` sí los nombra a todos, pero sólo fija geometría.
    const ASPECTO = ["color", "background", "background-color", "border", "border-color", "border-radius"];
    const aTodos = REGLAS.filter((r) => /\.kapi-actcol__in button(?!:not\(\.kapi-btn\))/.test(r.selector));
    expect(aTodos.map((r) => r.archivo)).toContain("styles/touch.css");
    const pisan = aTodos
      .filter((r) => ASPECTO.some((p) => r.props.has(p)))
      .map((r) => `${r.archivo} · ${r.selector}`);
    expect(pisan).toEqual([]);
  });
});
