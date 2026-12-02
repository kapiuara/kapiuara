import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findOrderTies, tieKey } from "../../scripts/cssOrder.mjs";

/*
 * Gate de orden de carga del CSS por componente (S20 de chrome-familia).
 *
 * Con la condición `kapi-css` cada componente trae su hoja y la app importa `@kapiuara/ui/base.css`
 * aparte. En qué orden quedan lo decide el bundler de la app, no la librería: Vite enlaza el CSS de
 * los chunks compartidos ANTES que el de la entrada, que es donde va `base.css`, así que la base
 * puede cargar ÚLTIMA. Pasó en el build de producción del Portal: `.kapi .kapi-panelcard { padding }`
 * de la base le ganó a `.kapi .kapi-panelcard--flush { padding: 0 }` de `KapiCard.css`, y la tarjeta
 * "flush" salía con padding. En dev no se ve (el servidor inyecta en orden de imports) y con
 * `styles.css` tampoco (todo en un archivo, la base primero).
 *
 * Regla: una regla co-locada no puede empatar en especificidad con una de la base que pega en el
 * mismo elemento y fija la misma propiedad con otro valor. El arreglo es que la identidad del
 * componente viva en la MISMA hoja que sus modificadores (el orden dentro del archivo decide, igual
 * en las dos formas de consumo) o, si la clase tiene que quedar en la base porque la dibujan
 * componentes que no importan la hoja, que el modificador también viva en la base.
 *
 * La lógica (parser, especificidad, sujeto) es pura y está probada con fragmentos en
 * `scripts/cssOrder.test.mjs`.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rel = (p: string) => relative(SRC, p).split(sep).join("/");
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

const BASE = ["styles/kapi.css", "styles/shell.css", "styles/touch.css"];
const base = BASE.map((file) => ({ file, css: readFileSync(join(SRC, file), "utf8") }));
const colocated = walk(join(SRC, "components"))
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ file: rel(f), css: readFileSync(f, "utf8") }));

/**
 * Pares que el escaneo ve pero que nunca pegan en el mismo elemento: el escaneo no mira los
 * ancestros, y estos los tienen excluyentes. Cada uno con su motivo.
 */
const NOT_THE_SAME_ELEMENT: Record<string, string> = {
  "components/inputs/KapiInputGroup.css .kapi .kapi-inputgroup > .kapi-btn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "`.kapi-cbcol--presets` es la celda de cabecera de la columna de selección de KapiTable: adentro va el menú de condiciones, nunca un KapiInputGroup.",
  "components/inputs/KapiInputGroup.css .kapi .kapi-inputgroup > .kapi-btn--iconbtn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "Ídem: la cabecera de selección de KapiTable no aloja un KapiInputGroup.",
  "components/layout/KapiRail.css .kapi .kapi-rail__more > .kapi-btn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "El «Más» del rail vive en la barra de navegación, nunca dentro de la cabecera de una tabla."
};

/**
 * Pares reales todavía abiertos en hojas que este cambio no podía tocar (otro escritor tenía el
 * archivo). NO son excepciones: el test de abajo exige que sigan existiendo, así que al arreglarlos
 * el gate pide sacarlos de acá.
 */
const PENDING: Record<string, string> = {
  "components/navigation/navigation.css .kapi .kapi-ctxslot.is-collapsed .kapi-ctxslot__reopen ~ .kapi .kapi-ctxslot.is-collapsed .kapi-ctxslot__reopen":
    "navigation.css lo estaba editando otro escritor (W9).",
  "components/navigation/navigation.css .kapi .kapi-ctxpanel.is-collapsed ~ .kapi .kapi-ctxslot__inner > .kapi-ctxpanel":
    "navigation.css lo estaba editando otro escritor (W9).",
  "components/navigation/navigation.css .kapi .kapi-navmini .kapi-ctxpanel ~ .kapi .kapi-ctxslot__inner > .kapi-ctxpanel":
    "navigation.css lo estaba editando otro escritor (W9).",
  "components/layout/KapiAccountMenu.css .kapi-acct .kapi-ctxmenu__item ~ .kapi .kapi-ctxmenu__item":
    "KapiAccountMenu.css quedó fuera del alcance de T15; la regla no lleva `.kapi` y empata (0,2,0) con la del ítem de menú."
};

const found = findOrderTies(base, colocated);

describe("orden de carga del CSS por componente", () => {
  it("el escaneo lee las hojas (si esto da 0, se rompió el parser y el gate pasa en falso)", () => {
    expect(colocated.length).toBeGreaterThan(50);
    expect(base.every(({ css }) => css.length > 1000)).toBe(true);
  });

  it("ninguna regla co-locada empata con la base en el mismo elemento y la misma propiedad", () => {
    const offenders = found
      .filter((tie) => !(tieKey(tie) in NOT_THE_SAME_ELEMENT) && !(tieKey(tie) in PENDING))
      .map((tie) => `${tieKey(tie)} [${tie.props.join(", ")}] (${tie.baseFile})`);
    expect(offenders).toEqual([]);
  });

  it("las excepciones y los pendientes siguen existiendo (si no, sacalos de la lista)", () => {
    const keys = new Set(found.map(tieKey));
    const stale = [...Object.keys(NOT_THE_SAME_ELEMENT), ...Object.keys(PENDING)].filter((k) => !keys.has(k));
    expect(stale).toEqual([]);
  });
});
