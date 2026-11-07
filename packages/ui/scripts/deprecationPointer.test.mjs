import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Un `@deprecated` que no dice con qué reemplazarlo pone el gate en rojo.
 *
 * POR QUÉ EXISTE. La política de este repo es que un renombre nunca rompe: el nombre viejo queda
 * como alias `@deprecated` hasta 1.0, con el reemplazo nombrado. Hoy se cumple entero —209 de 209
 * marcas nombran su reemplazo— pero se cumple POR DISCIPLINA: nada impide que la 210 llegue sin
 * decirlo, y nadie lo notaría hasta que alguien choque con ella.
 *
 * Y el costo de una que no lo diga no es estético. Un `@deprecated` pelado le dice al consumidor
 * «esto se va» sin decirle a dónde ir, así que la única salida es leer el código de la librería o
 * preguntar. Eso convierte una migración de un renglón en una investigación.
 *
 * QUÉ CUENTA COMO NOMBRAR EL REEMPLAZO. No se exige una forma fija: alcanza con que el texto diga
 * a dónde ir («Usa `X`», «pasa a `Y`», «ahora va en `tone`») o por qué ya no hay a dónde («sin
 * efecto», «se quita en 1.0»). Eso último también es una respuesta: dice que se puede borrar la
 * llamada y listo.
 *
 * LO QUE ESTE GATE NO HACE: no verifica que el reemplazo EXISTA ni que el texto sea bueno. Eso no
 * lo prueba ningún test. Prueba que la pregunta esté contestada.
 */

const DIR = dirname(fileURLToPath(import.meta.url));
const SRC = join(DIR, "..", "src");

/** Formas en que una marca puede contestar «¿y entonces qué uso?». */
const NOMBRA_REEMPLAZO =
  /Usa|Usar|Use|reemplaz|pasa a|ahora va|en su lugar|se quita|sin efecto|Lo decide|ya no/i;

const fuentes = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const r = join(dir, n);
    if (statSync(r).isDirectory()) return n === "test" ? [] : fuentes(r);
    return /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [r] : [];
  });

/** Cada marca con el texto que la sigue, incluidas las líneas de continuación del bloque JSDoc. */
const marcas = () =>
  fuentes(SRC).flatMap((ruta) => {
    const texto = readFileSync(ruta, "utf8");
    return [...texto.matchAll(/@deprecated([^\n]*(?:\n\s*\*[^\n/]*)*)/g)].map((m) => ({
      archivo: relative(SRC, ruta),
      linea: texto.slice(0, m.index).split("\n").length,
      texto: m[1].replace(/\s*\*\s*/g, " ").trim()
    }));
  });

describe("política de deprecación", () => {
  it("toda marca `@deprecated` dice con qué reemplazarla", () => {
    const mudas = marcas()
      .filter((m) => !NOMBRA_REEMPLAZO.test(m.texto))
      .map((m) => `${m.archivo}:${m.linea} — ${m.texto || "(sin texto)"}`);
    expect(
      mudas,
      "un `@deprecated` sin reemplazo deja al consumidor leyendo el código de la librería"
    ).toEqual([]);
  });

  it("hay marcas que revisar, así que el test no pasa por estar vacío", () => {
    // Si un refactor rompiera el escaneo, el test de arriba pasaría en verde sin mirar nada.
    expect(marcas().length).toBeGreaterThan(100);
  });
});
