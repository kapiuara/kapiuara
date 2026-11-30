import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * `styles/kapi.css` escribe TODA su base scopeada bajo `.kapi`, para convivir con la app que la
 * hospeda sin tocar `:root` ni `<body>`. Eso le da especificidad (0,2,0) a cada regla base.
 *
 * Los archivos CSS por componente no están scopeados, así que una modificadora suelta como
 * `.kapi-check--desc` pesa (0,1,0) y PIERDE contra su propia base aunque esté escrita después.
 * El resultado no es un error ni un warning: la regla se escribe, se envía al navegador y no hace
 * nada. Pasó de verdad — la casilla con ayuda nunca se alineó arriba, y se descubrió midiendo
 * píxeles en el consumidor, que es el lugar más caro para descubrirlo.
 *
 * Este test compara propiedad contra propiedad: sólo falla cuando la modificadora y su base pelean
 * por la MISMA, que es cuando la especificidad decide algo.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../src");
const BASE = readFileSync(join(RAIZ, "styles/kapi.css"), "utf8");

const cssDeComponentes = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return cssDeComponentes(p);
    return n.endsWith(".css") ? [p] : [];
  });

/** Propiedades que la base le pone a una clase, en reglas que pesan (0,2,0) o más. */
const propsDeLaBase = (clase) => {
  const props = new Set();
  const bloques = BASE.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  const nombre = new RegExp(`\\.${clase}(?![a-z0-9_-])`);
  for (const [, sel, cuerpo] of bloques) {
    if (!nombre.test(sel)) continue;
    for (const [, prop] of cuerpo.matchAll(/^\s*([a-z-]+)\s*:/gm)) props.add(prop);
  }
  return props;
};

describe("especificidad entre la base scopeada y las modificadoras por componente", () => {
  it("ninguna modificadora pelea una propiedad que su base ya fija con más peso", () => {
    const perdedoras = [];
    for (const archivo of cssDeComponentes(join(RAIZ, "components"))) {
      const css = readFileSync(archivo, "utf8");
      for (const [, sel, raiz, cuerpo] of css.matchAll(
        /^(\.(kapi-[a-z0-9_-]+)--[a-z0-9-]+[^{,\n]*)\s*\{([^}]*)\}/gm
      )) {
        if (sel.startsWith(".kapi ")) continue; // ya scopeada: pesa lo mismo que la base
        const mias = new Set([...cuerpo.matchAll(/^\s*([a-z-]+)\s*:/gm)].map(([, p]) => p));
        const suyas = propsDeLaBase(raiz);
        const peleadas = [...mias].filter((p) => suyas.has(p));
        if (peleadas.length > 0) {
          perdedoras.push(`${archivo.split("/src/")[1]} · ${sel.trim()} pierde: ${peleadas.join(", ")}`);
        }
      }
    }
    expect(perdedoras).toEqual([]);
  });

  it("ninguna modificadora se busca a sí misma como descendiente", () => {
    /*
     * `.kapi-check--desc .kapi-check input` pide un `.kapi-check` DENTRO de un `.kapi-check`, y
     * no hay tal cosa: la modificadora ES ese elemento. Se escribe por inercia de copiar el
     * selector base, y tampoco avisa nada.
     */
    const imposibles = [];
    for (const archivo of cssDeComponentes(join(RAIZ, "components"))) {
      for (const [, sel, raiz] of readFileSync(archivo, "utf8").matchAll(
        /^(\.(kapi-[a-z0-9_-]+)--[a-z0-9-]+\s+[^{,\n]*)\s*\{/gm
      )) {
        if (new RegExp(`\\.${raiz}(?![a-z0-9_-])`).test(sel.slice(sel.indexOf(" ")))) {
          imposibles.push(`${archivo.split("/src/")[1]} · ${sel.trim()}`);
        }
      }
    }
    expect(imposibles).toEqual([]);
  });
});
