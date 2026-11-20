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
 * Cubre todo archivo de texto versionado (y los nuevos sin commitear, para que el error aparezca
 * antes de versionarlos), no sólo el CHANGELOG: el modo de fallo es del merge, no de un archivo.
 */

const LT = "<".repeat(7);
const EQ = "=".repeat(7);
const GT = ">".repeat(7);

/** Las tres formas, más la que escribe prettier al escapar el separador en Markdown. */
const MARKERS = [LT, EQ, GT, `\\${EQ}`];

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

/** Una línea es un marcador si EMPIEZA con él: dentro de una oración puede ser texto legítimo. */
const marcadoresDe = (contenido) =>
  contenido.split("\n").flatMap((linea, i) => {
    const limpia = linea.trimEnd();
    const hit = MARKERS.find((m) => limpia === m || limpia.startsWith(`${m} `));
    return hit === undefined ? [] : [`${i + 1}: ${limpia.slice(0, 40)}`];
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
      "quedó un merge sin terminar: resolvé el conflicto y borrá los marcadores (ojo, prettier escapa el separador en Markdown y lo esconde de un grep)"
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

  it("reconoce las tres formas y la que escapa prettier", () => {
    expect(marcadoresDe(`a\n${LT} HEAD\nb`)).toEqual(["2: <<<<<<< HEAD"]);
    expect(marcadoresDe(`a\n${EQ}\nb`)).toEqual(["2: ======="]);
    expect(marcadoresDe(`a\n${GT} abc123\nb`)).toEqual(["2: >>>>>>> abc123"]);
    // La forma que escondió el caso real: prettier escapa el separador para que no sea un setext.
    expect(marcadoresDe(`a\n\\${EQ}\nb`)).toEqual(["2: \\======="]);
  });

  it("no confunde texto legítimo con un marcador", () => {
    // Una tabla de Markdown, una regla horizontal y el marcador nombrado dentro de una oración.
    expect(marcadoresDe("| --- | --- |\n---\n***")).toEqual([]);
    expect(marcadoresDe(`el texto dice ${LT} y sigue`)).toEqual([]);
    expect(marcadoresDe(`\`${EQ}\` entre backticks`)).toEqual([]);
  });
});
