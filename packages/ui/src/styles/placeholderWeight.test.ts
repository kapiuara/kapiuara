import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * El texto de sugerencia de un campo NUNCA pesa como su valor.
 *
 * Los campos de la librería escriben su valor en 600 (`.kapi-input` lleva `font: 600 13px`, y
 * `.kapisel__box` y `.kapi-taginput` declaran el peso aparte), y la sugerencia sólo pisaba el
 * `color`. A igual peso y tamaño el violeta apagado no alcanza: en un front real «2018» y «Técnico
 * mecánico electricista» se leían como datos ya cargados del formulario, no como pistas.
 *
 * Aclarar el color NO es la salida: `--kapi-muted-2` mide 5.14:1 sobre `--kapi-bg` —la superficie
 * clara más oscura, que es la que manda para texto oscuro— y el siguiente paso de la rampa cae a
 * 4.48:1, abajo del 4.5:1 de AA. La rampa de énfasis de `tokens.css` ya lo dice con todas las
 * letras: desde `ink-3` la banda de color es estrecha a propósito y la diferencia la termina de
 * hacer el peso. Así que el peso es el arreglo, y este gate lo sostiene para los campos que vengan.
 *
 * Por qué un gate y no sólo el arreglo: los campos con sugerencia son siete hojas distintas y la
 * regresión es invisible para todo lo demás. jsdom no aplica CSS, así que ningún test DOM la ve; y
 * la regresión visual tampoco avisaría, porque una captura sólo prueba «no cambió» y la baseline
 * fotografiaría el defecto desde el día uno. Lo único que lo caza es leer el CSS.
 */

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, "..");

/**
 * `mantine-compat.css` imita a Mantine a propósito y sólo le pisa el color (Mantine deja la
 * sugerencia gris y la librería la tiñe de violeta). El peso lo hereda de la regla base, que este
 * mismo gate mantiene en 400, así que la compatibilidad sale gratis y declararlo ahí sería ruido.
 */
const EXCLUDED = ["styles/mantine-compat.css"];

const cssFiles = readdirSync(srcDir, { recursive: true, encoding: "utf8" })
  .filter((p) => p.endsWith(".css"))
  .map((p) => p.split("\\").join("/"))
  .filter((p) => !EXCLUDED.includes(p))
  .sort();

/** Una regla es «de sugerencia» si su sujeto es el pseudoelemento nativo o la pieza que lo imita. */
const isPlaceholderRule = (selector: string) =>
  /::placeholder\b/.test(selector) || /__placeholder\b/.test(selector);

/*
 * Se agrupa POR SELECTOR, no por regla, y hace falta: una pieza de sugerencia puede tener más de una
 * regla y sólo una es la de tipografía. `.kapisel__placeholder` va en dos —comparte con
 * `.kapisel__single` la de recorte con elipsis, y tiene la suya para el color—, así que exigirle el
 * peso a cada regla reprobaría la de `overflow`, que no tiene nada que ver. Lo que importa es que
 * cada pieza declare el peso en ALGUNA de sus reglas.
 */
const bySelector = new Map<string, { files: Set<string>; weights: Set<string> }>();
for (const file of cssFiles) {
  for (const rule of parseRules(readFileSync(join(srcDir, file), "utf8")) as {
    selector: string;
    props: Map<string, { value: string }>;
  }[]) {
    if (!isPlaceholderRule(rule.selector)) continue;
    const entry = bySelector.get(rule.selector) ?? { files: new Set(), weights: new Set() };
    entry.files.add(file);
    const weight = rule.props.get("font-weight")?.value.trim();
    if (weight) entry.weights.add(weight);
    bySelector.set(rule.selector, entry);
  }
}

describe("texto de sugerencia de los campos", () => {
  it("encuentra las piezas de sugerencia de la librería", () => {
    // Red de seguridad del propio gate: si un refactor mueve o renombra las hojas, el escaneo
    // devolvería cero reglas y todo lo de abajo pasaría en verde sin haber mirado nada.
    expect(bySelector.size).toBeGreaterThanOrEqual(7);
    expect([...bySelector.values()].flatMap((e) => [...e.files])).toContain("styles/kapi.css");
  });

  it("declara peso 400 en cada una, para que no se lea como un valor cargado", () => {
    const wrong = [...bySelector]
      .filter(([, e]) => !(e.weights.size === 1 && e.weights.has("400")))
      .map(
        ([selector, e]) =>
          `${[...e.files].join(", ")} · ${selector} · font-weight: ${[...e.weights].join("/") || "(sin declarar)"}`
      );
    expect(wrong).toEqual([]);
  });
});
