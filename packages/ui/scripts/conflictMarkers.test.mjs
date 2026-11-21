import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Un marcador de conflicto sin resolver no lo frena nada, y casi llegó al CHANGELOG publicado.
 *
 * Qué pasó: al mergear tres ramas de una misma feature, `packages/ui/CHANGELOG.md` quedó con un
 * `<<<<<<< HEAD` y su `=======` entre dos secciones. El contenido de las dos estaba íntegro, así que
 * no se notaba leyendo el diff. Y los cuatro gates del repo pasaron en verde:
 *
 * - `tsc` y `eslint` no miran Markdown.
 * - Ningún test lee el CHANGELOG.
 * - Y prettier **lo escapó en vez de quejarse**: un `=======` solo en una línea sería un encabezado
 *   setext de Markdown, así que lo reescribió como `\=======` y después reportó el archivo como bien
 *   formateado. O sea que no sólo no falló: escondió la evidencia de un `rg '^=======$'`.
 *
 * Por eso este gate busca las tres formas, la escapada incluida, y por eso arma los marcadores por
 * pedazos: si los escribiera literales, este archivo se denunciaría solo.
 *
 * Y VOLVIÓ A PASAR, en el release 0.16.0, con el gate ya puesto y en verde. Esta vez el que quedó fue
 * el de cierre, y prettier lo escondió por OTRO camino: `>>>>>>>` es un blockquote de Markdown de
 * siete niveles, así que no lo escapa —lo REESCRIBE a su forma canónica anidada, `> > > > > > >`— y
 * declara el archivo bien formateado. Medido. De ahí salen los tres agujeros que cierra esta versión:
 *
 * - **La forma espaciada del cierre.** Es la que se escapó: quedó en el CHANGELOG de la 0.16.0, del
 *   merge de `850fb41`. No se cita la línea a propósito: este mismo cambio la borra y el número
 *   deriva solo con cada release.
 * - **El marcador de BASE de diff3 (`|||||||`), que faltaba entero.** Con
 *   `merge.conflictStyle = diff3|zdiff3` git escribe cuatro marcadores, no tres.
 * - **Los indentados.** Dentro de un ítem de lista prettier les pone dos espacios adelante, y el
 *   matcher hacía `trimEnd()`, que no toca el principio de la línea.
 *
 * La lección, que es la que importa para el próximo: NO alcanza con enumerar lo que escribe git. Hay
 * que enumerar lo que queda DESPUÉS del formateador, y medirlo, porque prettier tiene una
 * transformación distinta por marcador según la gramática de Markdown que cada uno dispara.
 *
 * Cubre todo archivo de texto versionado (y los nuevos sin commitear, para que el error aparezca
 * antes de versionarlos), no sólo el CHANGELOG: el modo de fallo es del merge, no de un archivo.
 */

const LT = "<".repeat(7);
/** El lado del ANCESTRO: git lo escribe con `merge.conflictStyle = diff3` o `zdiff3`. */
const BASE = "|".repeat(7);
const EQ = "=".repeat(7);
const GT = ">".repeat(7);

/** Lo que ESCRIBE PRETTIER a partir del cierre: un blockquote anidado de siete niveles. */
const GT_PRETTIER = GT.split("").join(" ");

/**
 * Los cuatro que escribe git, más la que escribe prettier al escapar el separador en Markdown.
 *
 * `GT` queda en la lista aunque `RE_CIERRE` ya lo cubra entero (misma forma pegada, mismo final).
 * Es redundante a propósito: la lista vale como enumeración de lo que escribe git, y sacarlo la
 * dejaría con tres de los cuatro. Quien afloje o apriete una de las dos tiene que mirar la otra.
 */
const MARKERS = [LT, BASE, EQ, GT, `\\${EQ}`];

/**
 * El cierre con cualquier cantidad de espacios entre los `>`: lo que escribe git (`>>>>>>>`), lo
 * que deja prettier (`> > > > > > >`) y cualquier mezcla intermedia.
 *
 * EXACTAMENTE SIETE, y el `(?! *>)` es lo que lo hace cierto. Sin él, `(?: |$)` acepta el espacio
 * que va antes del octavo `>`, así que un blockquote espaciado de OCHO niveles —`> > > > > > > >`—
 * matcheaba, mientras el de ocho pegados —`>>>>>>>>`— se rechazaba bien. Un gate de CI que caza de
 * más frena todos los PR, así que el falso positivo importa tanto como el marcador que se escapa.
 */
const RE_CIERRE = /^>(?: *>){6}(?! *>)(?: |$)/;

/** Binarios y lo que legítimamente puede contener una línea de iguales. */
const SKIP_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".pdf",
  ".zip",
  ".lock"
]);

/**
 * ¿Es un archivo que se puede leer? No alcanza con `existsSync`.
 *
 * `git ls-files --others` NO desciende a un repositorio anidado: lo emite como **una sola entrada de
 * directorio** con barra final, y `.claude/worktrees/` es exactamente eso. Con `existsSync` la
 * entrada pasa el filtro y `readFileSync` tira `EISDIR`, que no dice nada de lo que pasó. Mismo
 * filtro que `renameBrand.test.mjs`, por el mismo motivo.
 */
const esArchivo = (ruta) => {
  try {
    return statSync(ruta).isFile();
  } catch {
    // Un enlace roto o una carrera con otro proceso no son el objeto de este gate.
    return false;
  }
};

/**
 * Una línea es un marcador si EMPIEZA con él: dentro de una oración puede ser texto legítimo.
 *
 * `trim()` y no `trimEnd()`: prettier indenta el marcador dentro de un ítem de lista, y un marcador
 * con dos espacios adelante sigue siendo un merge sin terminar.
 */
const marcadoresDe = (contenido) =>
  contenido.split("\n").flatMap((linea, i) => {
    const limpia = linea.trim();
    const esMarcador =
      RE_CIERRE.test(limpia) || MARKERS.some((m) => limpia === m || limpia.startsWith(`${m} `));
    return esMarcador ? [`${i + 1}: ${limpia.slice(0, 40)}`] : [];
  });

describe("marcadores de conflicto", () => {
  it("ningún archivo versionado los deja sin resolver", () => {
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
      cwd: root,
      encoding: "utf8"
    })
      .split("\0")
      .filter((f) => f && !SKIP_EXT.has(extname(f)) && esArchivo(join(root, f)));

    const culpables = files.flatMap((file) => {
      // Este archivo nombra los marcadores a propósito; se excluye para no denunciarse solo.
      if (file.endsWith("scripts/conflictMarkers.test.mjs")) return [];
      const buffer = readFileSync(join(root, file));
      if (buffer.includes(0)) return [];
      const hits = marcadoresDe(buffer.toString("utf8"));
      return hits.length > 0 ? [`${file}\n    ${hits.join("\n    ")}`] : [];
    });

    expect(
      culpables,
      "quedó un merge sin terminar: resolvé el conflicto y borrá los marcadores (ojo: en Markdown prettier escapa el separador y reescribe el cierre como blockquote anidado, así que un `rg` por la forma cruda no los encuentra)"
    ).toEqual([]);
    // Recorre todos los archivos del repo: con la máquina cargada puede pasar los 5 s por defecto.
  }, 60_000);

  it("el escaneo encuentra archivos, así que no está midiendo el vacío", () => {
    // Sin esto, un filtro de más dejaría el gate en verde para siempre sin haber leído nada:
    // exactamente el modo de fallo silencioso que viene a cerrar.
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
    const files = execFileSync("git", ["ls-files", "-z", "--cached"], { cwd: root, encoding: "utf8" })
      .split("\0")
      .filter((f) => f && !SKIP_EXT.has(extname(f)) && esArchivo(join(root, f)));
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((f) => f.endsWith("packages/ui/CHANGELOG.md"))).toBe(true);
  });

  /*
   * El de BASE de diff3 (`|||||||`) faltaba entero.
   *
   * Con `merge.conflictStyle = diff3` o `zdiff3`, git escribe CUATRO marcadores y no tres: entre
   * `<<<<<<<` y `=======` va el lado del ancestro común. El gate nació mirando tres, así que en esa
   * configuración —que es la que recomienda media internet para resolver conflictos— una sección
   * entera del ancestro podía quedar en el archivo sin que nada la frene.
   */
  it("reconoce el marcador de base de diff3", () => {
    expect(marcadoresDe(`a\n${BASE} 850fb41\nb`)).toEqual([`2: ${BASE} 850fb41`]);
    expect(marcadoresDe(`a\n${BASE}\nb`)).toEqual([`2: ${BASE}`]);
  });

  /*
   * LA FORMA QUE SE ESCAPÓ DE VERDAD: llegó a `main` en el release 0.16.0.
   *
   * `>>>>>>>` es un blockquote de Markdown de siete niveles, así que prettier no lo escapa como al
   * separador: lo REESCRIBE a su forma canónica anidada, `> > > > > > >`, y después declara el
   * archivo bien formateado. Medido: `prettier --write` lo convierte y `prettier --check` pasa en
   * verde. Ninguna de las cuatro formas que miraba el gate matchea eso, y el marcador quedó en
   * `packages/ui/CHANGELOG.md:91` con los cuatro gates del repo verdes, este incluido.
   */
  it("reconoce el blockquote que prettier escribe a partir del marcador de cierre", () => {
    expect(marcadoresDe(`a\n${GT_PRETTIER} 850fb41\nb`)).toEqual([`2: ${GT_PRETTIER} 850fb41`]);
    expect(marcadoresDe(`a\n${GT_PRETTIER}\nb`)).toEqual([`2: ${GT_PRETTIER}`]);
  });

  /*
   * Y PRETTIER TAMBIÉN LOS INDENTA. Dentro de un ítem de lista los cuatro quedan con dos espacios
   * adelante (medido con el prettier del repo). El matcher hacía `trimEnd()`, que no toca el
   * principio de la línea, así que un conflicto dentro de una lista pasaba igual.
   */
  it("reconoce un marcador indentado, que es lo que deja prettier dentro de una lista", () => {
    for (const marca of [`${LT} HEAD`, `${BASE} 850fb41`, EQ, `${GT} 850fb41`])
      expect(marcadoresDe(`- un item\n\n  ${marca}\n`)).toEqual([`3: ${marca}`]);
  });

  it("reconoce las cuatro formas de git y la que escapa prettier", () => {
    expect(marcadoresDe(`a\n${LT} HEAD\nb`)).toEqual(["2: <<<<<<< HEAD"]);
    expect(marcadoresDe(`a\n${BASE} abc123\nb`)).toEqual(["2: ||||||| abc123"]);
    expect(marcadoresDe(`a\n${EQ}\nb`)).toEqual(["2: ======="]);
    expect(marcadoresDe(`a\n${GT} abc123\nb`)).toEqual(["2: >>>>>>> abc123"]);
    // La forma que escondió el caso real: prettier escapa el separador para que no sea un setext.
    expect(marcadoresDe(`a\n\\${EQ}\nb`)).toEqual(["2: \\======="]);
  });

  /*
   * El contrato de «exactamente siete» estaba enunciado y sin probar, y era FALSO para la forma
   * espaciada: `(?: |$)` aceptaba el espacio previo al octavo `>`. La asimetría era el olor —ocho
   * pegados se rechazaba, ocho espaciados no—, y el costo de ese agujero es un falso positivo que
   * frena el gate, no un marcador que se escapa.
   */
  it("ocho niveles no son un marcador, ni pegados ni espaciados", () => {
    const ocho = ">".repeat(8);
    expect(marcadoresDe(`a\n${ocho}\nb`)).toEqual([]);
    expect(marcadoresDe(`a\n${ocho} algo\nb`)).toEqual([]);
    const ochoEspaciado = ocho.split("").join(" ");
    expect(marcadoresDe(`a\n${ochoEspaciado}\nb`)).toEqual([]);
    expect(marcadoresDe(`a\n${ochoEspaciado} algo\nb`)).toEqual([]);
    // Y seis tampoco, para que el siete no sea «siete o más» por el otro lado.
    const seis = ">".repeat(6).split("").join(" ");
    expect(marcadoresDe(`a\n${seis} algo\nb`)).toEqual([]);
  });

  it("no confunde texto legítimo con un marcador", () => {
    // Una tabla de Markdown, una regla horizontal y el marcador nombrado dentro de una oración.
    expect(marcadoresDe("| --- | --- |\n---\n***")).toEqual([]);
    expect(marcadoresDe(`el texto dice ${LT} y sigue`)).toEqual([]);
    expect(marcadoresDe(`\`${EQ}\` entre backticks`)).toEqual([]);
  });
});
