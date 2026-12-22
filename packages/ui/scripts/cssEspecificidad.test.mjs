import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseRules, splitTopLevel } from "./cssOrder.mjs";

/*
 * La base se escribe scopeada bajo `.kapi`, para convivir con la app que la hospeda sin tocar
 * `:root` ni `<body>`. Eso le da especificidad (0,2,0) a cada regla base.
 *
 * Una modificadora suelta como `.kapi-check--desc` pesa (0,1,0) y PIERDE contra su propia base
 * aunque esté escrita después. El resultado no es un error ni un warning: la regla se escribe, se
 * envía al navegador y no hace nada. Pasó de verdad — la casilla con ayuda nunca se alineó arriba,
 * y se descubrió midiendo píxeles en el consumidor, que es el lugar más caro para descubrirlo.
 *
 * Este test compara propiedad contra propiedad: sólo falla cuando la modificadora y su base pelean
 * por la MISMA, que es cuando la especificidad decide algo.
 *
 * Lee TODAS las hojas de `src/`, de los dos lados. Antes la base era sólo `styles/kapi.css` y las
 * modificadoras sólo las de `components/` escritas en la columna 0 y sin lista de selectores; pero
 * la base de casi todos los componentes ya vive en su hoja co-locada (anidada bajo `.kapi { … }`),
 * así que una modificadora suelta contra ESA base no la miraba nadie, ni una dentro de una lista
 * (`.a--x,\n.b--y { … }`), ni una de `styles/`. Las reglas se leen con el anidado resuelto y su
 * especificidad real (`parseRules`): pelea quien fija la misma propiedad con MÁS peso; el empate lo
 * decide el orden, y eso es de `src/styles/cssOrder.test.ts`.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../src");

const hojasCss = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return hojasCss(p);
    return n.endsWith(".css") ? [p] : [];
  });

/** Reglas de todas las hojas, cada una con el archivo del que salió. */
const reglasDe = (hojas) =>
  hojas.flatMap(({ archivo, css }) => parseRules(css).map((regla) => ({ ...regla, archivo })));

const pesaMas = (a, b) => (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0;

/** `.kapi-x` exacta: no `.kapi-x--mod`, `.kapi-x__parte` ni `.kapi-x-otra`. */
const nombra = (clase) => new RegExp(`\\.${clase}(?![a-z0-9_-])`);

/** Modificadoras sueltas (sin el scope `.kapi`) que pelean una propiedad que su base fija con más peso. */
const modificadorasQuePierden = (reglas) => {
  const perdedoras = [];
  for (const mod of reglas) {
    const raiz = /^\.(kapi-[a-z0-9_-]+?)--[a-z0-9-]+/.exec(mod.selector)?.[1];
    if (!raiz) continue;
    const esBase = nombra(raiz);
    for (const base of reglas) {
      if (!esBase.test(base.selector) || !pesaMas(base.specificity, mod.specificity)) continue;
      const peleadas = [...mod.props.keys()].filter((p) => base.props.has(p));
      if (peleadas.length > 0) {
        perdedoras.push(
          `${mod.archivo} · ${mod.selector} pierde ${peleadas.join(", ")} contra ${base.archivo} · ${base.selector}`
        );
      }
    }
  }
  return perdedoras;
};

/*
 * Bloques cuya modificadora va, a propósito, en un ELEMENTO ENVOLVENTE y no en el bloque: ahí
 * «modificadora y adentro el bloque» sí existe. Una entrada nueva lleva su motivo.
 */
const MODIFICADORA_EN_EL_ENVOLTORIO = new Set([
  // `KapiSplit` pone `kapi-splitx--end|solo|below-*|hide|sticky` en `.kapi-splitx-cq` (el
  // contenedor de la consulta), y `.kapi-splitx` es su hijo: `.kapi-splitx--end > .kapi-splitx`.
  "kapi-splitx"
]);

const esCombinador = (ch) => ch === " " || ch === ">" || ch === "+" || ch === "~";
const sinParentesis = (compuesto) => {
  let fuera = "";
  let nivel = 0;
  for (const ch of compuesto) {
    if (ch === "(") nivel++;
    if (nivel === 0) fuera += ch;
    if (ch === ")") nivel--;
  }
  return fuera;
};

/** Selectores que piden el bloque DENTRO (o al lado) de su propia modificadora. */
const modificadorasQueSeBuscan = (reglas, permitidas = MODIFICADORA_EN_EL_ENVOLTORIO) => {
  const imposibles = new Set();
  for (const { selector, archivo } of reglas) {
    const compuestos = splitTopLevel(selector, esCombinador);
    compuestos.forEach((compuesto, i) => {
      for (const [, raiz] of sinParentesis(compuesto).matchAll(/\.(kapi-[a-z0-9_-]+?)--[a-z0-9-]+/g)) {
        if (permitidas.has(raiz)) continue;
        if (compuestos.slice(i + 1).some((c) => nombra(raiz).test(c))) {
          imposibles.add(`${archivo} · ${selector}`);
        }
      }
    });
  }
  return [...imposibles];
};

const REGLAS = reglasDe(
  hojasCss(RAIZ).map((p) => ({
    archivo: relative(RAIZ, p).split(sep).join("/"),
    css: readFileSync(p, "utf8")
  }))
);

describe("especificidad entre la base scopeada y las modificadoras sueltas", () => {
  it("lee todas las hojas: la base, las de `styles/` y las co-locadas", () => {
    const archivos = new Set(REGLAS.map((r) => r.archivo));
    expect(archivos).toContain("styles/kapi.css");
    expect(archivos).toContain("styles/shell.css");
    expect(archivos).toContain("components/inputs/checkControl.css");
    expect(archivos.size).toBeGreaterThan(100);
  });

  it("ninguna modificadora pelea una propiedad que su base ya fija con más peso", () => {
    expect(modificadorasQuePierden(REGLAS)).toEqual([]);
  });

  it("ninguna modificadora se busca a sí misma como descendiente", () => {
    /*
     * `.kapi-check--desc .kapi-check input` pide un `.kapi-check` DENTRO de un `.kapi-check`, y
     * no hay tal cosa: la modificadora ES ese elemento. Se escribe por inercia de copiar el
     * selector base, y tampoco avisa nada.
     */
    expect(modificadorasQueSeBuscan(REGLAS)).toEqual([]);
  });
});

describe("el gate ve lo que dice ver (fragmentos)", () => {
  const hojas = (...pares) => reglasDe(pares.map(([archivo, css]) => ({ archivo, css })));

  it("una modificadora suelta pierde contra la base de `kapi.css`", () => {
    const reglas = hojas(
      ["styles/kapi.css", ".kapi .kapi-check { align-items: center; gap: 4px; }"],
      ["components/a.css", ".kapi-check--desc { align-items: start; color: red; }"]
    );
    expect(modificadorasQuePierden(reglas)).toEqual([
      "components/a.css · .kapi-check--desc pierde align-items contra styles/kapi.css · .kapi .kapi-check"
    ]);
  });

  it("también contra una base co-locada y anidada bajo `.kapi`, en la misma hoja", () => {
    const reglas = hojas([
      "components/a.css",
      ".kapi { .kapi-scale { gap: 6px; } }\n.kapi-scale--tight { gap: 0; }"
    ]);
    expect(modificadorasQuePierden(reglas)).toEqual([
      "components/a.css · .kapi-scale--tight pierde gap contra components/a.css · .kapi .kapi-scale"
    ]);
  });

  it("también dentro de una lista de selectores y en una hoja de `styles/`", () => {
    const reglas = hojas(
      ["components/a.css", ".kapi .kapi-box { padding: 8px; }"],
      ["styles/shell.css", ".kapi-other--x,\n.kapi-box--flush { padding: 0; }"]
    );
    expect(modificadorasQuePierden(reglas)).toEqual([
      "styles/shell.css · .kapi-box--flush pierde padding contra components/a.css · .kapi .kapi-box"
    ]);
  });

  it("no hay pelea si la modificadora está scopeada, si no comparten propiedad o si es otra clase", () => {
    const reglas = hojas([
      "components/a.css",
      [
        ".kapi .kapi-box { padding: 8px; }",
        ".kapi .kapi-box--flush { padding: 0; }",
        ".kapi-box--tone { color: red; }",
        ".kapi .kapi-box-head { margin: 0; }",
        ".kapi-box-head--tight { padding: 0; }"
      ].join("\n")
    ]);
    expect(modificadorasQuePierden(reglas)).toEqual([]);
  });

  it("una modificadora que se busca adentro se ve suelta, scopeada y anidada", () => {
    const reglas = hojas([
      "components/a.css",
      [
        ".kapi-check--desc .kapi-check input { margin: 0; }",
        ".kapi { .kapi-box--flush > .kapi-box { padding: 0; } }",
        ".kapi .kapi-box--flush .kapi-box__body { padding: 0; }",
        ".kapi .kapi-row:not(.kapi-row--open) .kapi-row { margin: 0; }"
      ].join("\n")
    ]);
    expect(modificadorasQueSeBuscan(reglas)).toEqual([
      "components/a.css · .kapi-check--desc .kapi-check input",
      "components/a.css · .kapi .kapi-box--flush > .kapi-box"
    ]);
  });

  it("la lista de envoltorios deja pasar sólo el bloque que nombra", () => {
    const reglas = hojas(["components/a.css", ".kapi .kapi-splitx--end > .kapi-splitx { order: 1; }"]);
    expect(modificadorasQueSeBuscan(reglas)).toEqual([]);
    expect(modificadorasQueSeBuscan(reglas, new Set())).toHaveLength(1);
  });
});
