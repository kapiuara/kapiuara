/*
 * Un solo lugar donde se decide QUÉ es un import. Lo usan el gate del fuente (`logicEntry.mjs`) y
 * el de lo emitido (`distGraph.mjs`).
 *
 * Estaba duplicado en los dos, y mantener dos copias de una misma derivación ya salió mal dos veces
 * en este mismo mecanismo: el test que calculaba el conjunto por su cuenta dejaba de verificar al
 * generador, y este patrón arreglado en un archivo y no en el otro deja medio gate ciego.
 */

/** Cubre `from "x"`, `import "x"` de efecto e `import("x")` dinámico. */
const DESDE = /(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g;

/**
 * Quita comentarios antes de buscar imports.
 *
 * Sin esto, un `// import "react";` comentado hace fallar el gate: un falso ROJO que manda a buscar
 * un import que no existe. Es menos grave que un falso verde, pero igual de confuso, y lo encontró
 * el review nativo. No se tocan las comillas: el texto se reemplaza por espacios para no mover
 * ninguna posición.
 */
export const sinComentarios = (texto) =>
  texto
    .replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, antes) => antes + " ".repeat(m.length - antes.length));

/** Los módulos y paquetes que un archivo importa, sin lo que esté comentado. */
export const idsImportados = (texto) => [
  ...sinComentarios(texto).matchAll(DESDE)
].map(([, id]) => id);
