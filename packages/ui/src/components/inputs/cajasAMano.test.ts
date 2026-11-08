import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Una caja del design system armada a mano, cuando ya existe el componente, es ese componente mal
 * copiado. El demo es la referencia viva —la pantalla de la que se portan los chasis— así que un
 * marcado viejo acá no se queda acá: se copia a las apps, y de ahí a la guía del README.
 *
 * MEDIDO: dos clases, dos copias cada una. `kapi-filterchip` + `<input>` en `PersonasListView`, que
 * es `KapiSearchChip`; y `kapi-ctxsearch` en `ScreenPanels`, que es `KapiPanelSearch`. Las dos se
 * habían copiado ya a una app nueva, y una de ellas al ejemplo del README escrito para evitarlo.
 * La única señal de que algo no cerraba era que los íconos no coincidían entre copias
 * —`--kapi-muted-2` acá, `--kapi-primary` allá— porque el color lo elige quien copia.
 *
 * `KapiSearchChip` existe EXACTAMENTE por esto, y su propio JSDoc lo dice: entre `KapiFacetedSearch`
 * —potente, para muchos filtros combinables— y un `<input>` pelado no había nada, así que el caso
 * más común de todos, «un campo de texto al lado de dos o tres desplegables», se escribía a mano, y
 * en una sola app consumidora eso eran 31 pantallas repitiendo el mismo marcado.
 *
 * POR QUÉ ESTE GATE Y NO LA DOCUMENTACIÓN SOLA. El componente se publicó y el demo siguió armándolo
 * a mano en `PersonasListView`. Eso no quedó ahí: es la pantalla de la que se portan los chasis, así
 * que el marcado viejo se copió a una app nueva Y a la guía del README que se escribió para evitar
 * justamente este error. Tres copias del mismo defecto, y la única señal era que los dos íconos no
 * coincidían —`--kapi-muted-2` en el demo, `--kapi-primary` en la app— porque el color lo elige
 * quien copia.
 *
 * El demo no es un ejemplo de juguete: es la referencia viva. Un marcado viejo ahí se propaga.
 *
 * QUÉ NO PROHÍBE. `kapi-filterchip` sola sigue siendo válida: es la caja compartida con el chip de
 * `KapiDropdown` y con `KapiSelect variant="chip"`, y `src/` la reusa a propósito. Lo que marca es
 * la caja CON un `<input>` adentro, que es el caso que el componente ya resuelve —con su botón de
 * limpiar, su nombre accesible derivado del placeholder y su estado controlado o no.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const DEMO = join(HERE, "..", "..", "..", "demo");

/** Clase a mano → componente que ya la resuelve. */
const CAJAS = [
  { clase: "kapi-filterchip", componente: "KapiSearchChip" },
  { clase: "kapi-ctxsearch", componente: "KapiPanelSearch" }
] as const;

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : walk(full);
    return extname(entry.name) === ".tsx" ? [full] : [];
  });

/**
 * Nombre de la etiqueta JSX que ABRE el elemento donde cayó la clase, o `""` si la clase no está
 * dentro de una etiqueta (prosa, un comentario, una constante suelta).
 */
export const etiquetaQueAbre = (texto: string, posicion: number): string => {
  const apertura = texto.lastIndexOf("<", posicion);
  if (apertura === -1) return "";
  // Si entre el `<` y la clase ya se cerró una etiqueta, la clase está en el CONTENIDO, no en los
  // atributos: sin esto, un texto suelto se atribuiría al elemento anterior.
  if (texto.slice(apertura, posicion).includes(">")) return "";
  return /^<\s*([A-Za-z][\w.-]*)/.exec(texto.slice(apertura))?.[1] ?? "";
};

/**
 * Las dos formas en que aparece una caja escrita a mano, y hacen falta las DOS.
 *
 * `kapi-filterchip` va en un ENVOLTORIO (`<label>`) con el `<input>` adentro; `kapi-ctxsearch` va
 * en el `<input>` MISMO.
 *
 * Trabaja sobre el texto ENTERO con posiciones absolutas, no sobre una ventana de líneas, y eso es
 * lo que lo hace correcto: con una ventana que arranca en la línea de la clase, un `<input` escrito
 * en varias líneas queda ARRIBA del recorte y no se ve. Dos mutaciones pasaron en verde por eso
 * antes de llegar a esta forma.
 */
export const cajasAMano = (archivos: readonly string[], clase: string, leer = readFileSync): string[] => {
  const encontrados: string[] = [];
  for (const archivo of archivos) {
    const texto = String(leer(archivo, "utf8"));
    for (let idx = texto.indexOf(clase); idx !== -1; idx = texto.indexOf(clase, idx + 1)) {
      const linea = texto.slice(0, idx).split("\n").length;
      const culpable = `${archivo}:${linea}`;
      if (encontrados.includes(culpable)) continue;
      // (a) la clase va en el propio `<input>`.
      if (etiquetaQueAbre(texto, idx) === "input") {
        encontrados.push(culpable);
        continue;
      }
      // (b) la clase va en un envoltorio: el `<input>` está adentro, hasta el cierre del elemento.
      // Cortar en el cierre evita contar un `<input>` de OTRA caja más abajo.
      const hastaElCierre = texto.slice(idx).split(/<\/(?:label|div)>/)[0] ?? "";
      if (/<input\b/.test(hastaElCierre)) encontrados.push(culpable);
    }
  }
  return encontrados;
};

describe("cajas del design system armadas a mano", () => {
  it.each(CAJAS)("el demo no arma a mano lo que `$componente` ya resuelve", ({ clase, componente }) => {
    const archivos = walk(DEMO);
    expect(archivos.length).toBeGreaterThan(20);

    const culpables = cajasAMano(archivos, clase).map((f) => relative(join(HERE, "..", "..", ".."), f));

    expect(culpables, `usá \`<${componente} …/>\` en vez de escribir \`${clase}\` a mano`).toEqual([]);
  });
});
