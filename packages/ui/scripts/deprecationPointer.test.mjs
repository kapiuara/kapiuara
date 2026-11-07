import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Un `@deprecated` que no dice con qué reemplazarlo pone el gate en rojo.
 *
 * POR QUÉ EXISTE. La política de este repo es que un renombre nunca rompe: el nombre viejo queda
 * como alias `@deprecated` hasta 1.0, con el reemplazo nombrado. Hoy se cumple entero —209 de 209
 * marcas lo nombran— pero se cumple POR DISCIPLINA: nada impide que la 210 llegue muda, y nadie lo
 * notaría hasta que alguien choque con ella.
 *
 * Un `@deprecated` pelado le dice al consumidor «esto se va» sin decirle a dónde ir, así que su
 * única salida es leer el código de la librería. Convierte una migración de un renglón en una
 * investigación, que es justo lo que la política existe para evitar.
 *
 * QUÉ SE EXIGE, Y POR QUÉ ASÍ. Un NOMBRE ENTRE BACKTICKS en el bloque, o una frase explícita de que
 * no hay a dónde ir. La primera versión de este test aceptaba un verbo suelto («Usa», «se quita»,
 * «ya no») y eso dejaba pasar texto que no nombra nada: «ya no se usa», «Se quita.» y «Usamos otra
 * cosa» cruzaban el gate los tres. Un backtick no prueba que el reemplazo exista, pero sí que haya
 * algo concreto a lo que ir.
 *
 * SE LEE EL BLOQUE JSDOC ENTERO, no el texto después del tag. El reemplazo suele estar en la
 * descripción de la prop y el tag sólo cierra («Ancho mínimo del menú. Sin efecto: el menú crece al
 * ancho de sus opciones. @deprecated Ya no hace falta.»). Leyendo sólo lo de después, esa marca
 * aparecía como muda cuando no lo es: era un defecto de la lectura, no de la marca.
 *
 * LO QUE NO HACE: no verifica que el reemplazo exista ni que el texto sea bueno. Eso no lo prueba
 * ningún test. Prueba que la pregunta esté contestada.
 */

const DIR = dirname(fileURLToPath(import.meta.url));
const SRC = join(DIR, "..", "src");

/** Un nombre concreto al que ir. */
const NOMBRA_ALGO = /`[^`]+`/;

/** Y las dos formas de decir que no hay a dónde ir, que también es una respuesta. */
const NO_HAY_A_DONDE = /sin efecto|se quita en 1\.0/i;

const fuentes = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const r = join(dir, n);
    if (statSync(r).isDirectory()) return n === "test" ? [] : fuentes(r);
    return /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [r] : [];
  });

/** Cada bloque JSDoc (o comentario de línea) que lleva la marca, con su texto completo. */
const marcas = () =>
  fuentes(SRC).flatMap((ruta) => {
    const texto = readFileSync(ruta, "utf8");
    const enBloque = [...texto.matchAll(/\/\*\*((?:[^*]|\*(?!\/))*)\*\//g)];
    const enLinea = [...texto.matchAll(/(?<!\*)\/\/[^\n]*@deprecated[^\n]*/g)];
    return [...enBloque, ...enLinea]
      .filter((m) => (m[1] ?? m[0]).includes("@deprecated"))
      .map((m) => ({
        archivo: relative(SRC, ruta),
        linea: texto.slice(0, m.index).split("\n").length,
        texto: (m[1] ?? m[0]).replace(/\s*\*\s*/g, " ").trim()
      }));
  });

describe("política de deprecación", () => {
  it("toda marca `@deprecated` dice con qué reemplazarla", () => {
    const mudas = marcas()
      .filter((m) => !NOMBRA_ALGO.test(m.texto) && !NO_HAY_A_DONDE.test(m.texto))
      .map((m) => `${m.archivo}:${m.linea} — ${m.texto.slice(0, 90) || "(sin texto)"}`);
    expect(mudas, "nombrá el reemplazo entre backticks, o decí por qué no hay a dónde ir").toEqual([]);
  });

  it("escanea de verdad: si el escaneo se rompiera, el test de arriba pasaría vacío", () => {
    // No es un número de cobertura: es una red contra un refactor que deje el escáner sin leer nada.
    expect(marcas().length).toBeGreaterThan(100);
  });
});
