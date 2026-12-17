import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Todo control de formulario o de filtro saca su alto del TOKEN, nunca de su contenido.
 *
 * Este gate es el complemento de `controlHeights.test.ts`, y hacen falta los dos porque miran cosas
 * opuestas. Aquél caza un alto en px escrito a mano y exige derivarlo o justificarlo: mira el VALOR
 * de lo que está declarado. Éste mira la AUSENCIA, que es el agujero por el que entró el defecto.
 *
 * Qué pasó (2026-12-17, reportado desde un consumidor real): `.kapi-filterchip` no declaraba ni
 * `height` ni `min-height`. Su alto salía de `padding` + borde + la caja de línea de su contenido,
 * y es la caja compartida de tres componentes con contenidos distintos: el chip de `KapiSelect`
 * mete un `<span>`, el de `KapiDatePicker` mete un `<input>` de verdad y dos íconos, y
 * `KapiSearchChip` mete un campo de texto. Resultado: en una misma fila de filtros, el rango de
 * fechas se veía más alto que el select de al lado, y un chip vacío medía menos que uno con valor.
 *
 * Y había un segundo efecto, peor que el primero: `touch.css` sube la escala de controles a
 * `--kapi-tap` (44px, WCAG 2.5.5) redefiniendo `--kapi-ctl-h*`. Un control que no deriva de esos
 * tokens NO SUBE. Así que en el celular todos los controles llegaban a 44px menos los chips de
 * filtro, que se quedaban abajo del objetivo táctil. El gate de accesibilidad no lo vio porque el
 * CSS de la DEMO tenía su propio parche de `pointer: coarse` que los subía a 44 — o sea que lo que
 * fotografiaba el gate no era lo que recibía el consumidor. Ese parche se borró junto con este
 * arreglo, justamente para que la demo deje de tapar a la librería.
 *
 * Por qué un test y no una revisión: jsdom no aplica CSS, así que ningún test DOM mide un alto, y
 * una baseline visual sólo prueba «no cambió» — habría fotografiado el defecto desde el día uno,
 * como de hecho hizo.
 */

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");

/**
 * Cada familia de controles con su selector y el motivo por el que está en la lista. Un control
 * nuevo que comparta fila con estos va acá: es el único lugar donde se declara que algo es un
 * control y, por lo tanto, que su alto no lo decide su contenido.
 */
const CONTROLS: { selector: string; what: string }[] = [
  { selector: ".kapi-input", what: "campo de texto" },
  { selector: ".kapi-inputbox", what: "campo con adornos" },
  { selector: ".kapisel", what: "select" },
  { selector: ".kapi-filterchip", what: "chip de filtro (select chip, date chip, search chip)" },
  { selector: ".kapi-taginput__box", what: "campo de etiquetas" },
  { selector: ".kapi-facets", what: "búsqueda facetada" },
  { selector: ".kapi-searchtrigger", what: "disparador de búsqueda" },
  { selector: ".kapi-btn", what: "botón" }
];

/** Un alto vale si sale de la escala de controles o del piso táctil. */
const DERIVED = /var\(\s*--kapi-(ctl-h|tap)/;

/**
 * La casa escribe el alto de varios controles a través de una variable propia
 * (`--kapisel-h: var(--kapi-ctl-h)`), para que las variantes de tamaño la reasignen una sola vez
 * en lugar de repetir `min-height` cinco veces. Eso sigue siendo derivar del token, así que el
 * gate sigue la indirección en vez de exigir que el token se escriba pegado a la propiedad.
 * Dos saltos alcanzan de sobra para lo que hay; más que eso ya sería otra cosa y conviene que
 * falle y se mire.
 */
const CUSTOM = /var\(\s*(--[\w-]+)/g;
const SALTOS = 2;

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? cssFiles(path) : path.endsWith(".css") ? [path] : [];
  });

/** Todas las alturas declaradas en `src/`, por selector resuelto. */
const heightsBySelector = (): Map<string, { file: string; value: string }[]> => {
  const found = new Map<string, { file: string; value: string }[]>();
  for (const file of cssFiles(ROOT)) {
    for (const rule of parseRules(readFileSync(file, "utf8"))) {
      for (const prop of ["height", "min-height"]) {
        const declared = rule.props.get(prop);
        if (!declared) continue;
        const list = found.get(rule.selector) ?? [];
        list.push({ file: relative(ROOT, file), value: declared.value });
        found.set(rule.selector, list);
      }
    }
  }
  return found;
};

/**
 * El selector resuelto que escribe `parseRules` lleva el prefijo de la raíz y puede traer
 * modificadores. Acá interesa la regla BASE del control: la que lo nombra solo, sin otra clase ni
 * estado pegados.
 */
const isBaseRuleFor = (selector: string, control: string): boolean =>
  new RegExp(`(^|\\s)\\.kapi\\s+\\${control}$|(^|\\s)\\${control}$`).test(selector);

/**
 * Cada `--algo: valor` declarado en `src/`, para poder seguir la indirección. Se lee del texto y
 * no de `parseRules`, que descarta las propiedades personalizadas: no las devuelve en `props`.
 */
const DEFINITION = /^\s*(--[\w-]+)\s*:\s*([^;]+);/gm;

const customProperties = (): Map<string, string> => {
  const defs = new Map<string, string>();
  for (const file of cssFiles(ROOT)) {
    for (const m of readFileSync(file, "utf8").matchAll(DEFINITION)) {
      if (!defs.has(m[1]!)) defs.set(m[1]!, m[2]!.trim());
    }
  }
  return defs;
};

/** `true` si el valor llega al token de control siguiendo hasta `SALTOS` variables propias. */
const resolves = (value: string, defs: Map<string, string>, hop = 0): boolean => {
  if (DERIVED.test(value)) return true;
  if (hop >= SALTOS) return false;
  return [...value.matchAll(CUSTOM)].some((m) => {
    const next = defs.get(m[1]!);
    return next !== undefined && resolves(next, defs, hop + 1);
  });
};

describe("de dónde sale el alto de cada control", () => {
  const heights = heightsBySelector();
  const definitions = customProperties();

  it("la lista de controles no se vació por un refactor", () => {
    expect(CONTROLS.length).toBeGreaterThanOrEqual(8);
  });

  it.each(CONTROLS)("$what ($selector) declara un alto, y sale del token", ({ selector }) => {
    const declarations = [...heights.entries()]
      .filter(([sel]) => isBaseRuleFor(sel, selector))
      .flatMap(([, list]) => list);

    expect(
      declarations.length,
      `${selector} no declara 'height' ni 'min-height' en ninguna regla base.\n` +
        "Sin alto propio, su caja la decide su contenido: dos controles de la misma fila con " +
        "contenidos distintos quedan de alto distinto, el mismo control cambia de alto al " +
        "cargarle un valor, y en el celular NO sube al objetivo táctil, porque ese piso se " +
        "aplica redefiniendo --kapi-ctl-h*.\n" +
        "Derivá su alto de --kapi-ctl-h (o --kapi-tap)."
    ).toBeGreaterThan(0);

    const raw = declarations.filter((d) => !resolves(d.value, definitions));
    expect(
      raw,
      `${selector} declara un alto que no sale de la escala de controles: ` +
        raw.map((d) => `${d.file} -> ${d.value}`).join(", ")
    ).toEqual([]);
  });
});
