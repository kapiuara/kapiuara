// CSS por componente (opt-in). Cada módulo de dist importa su propio CSS con un subpath import del
// paquete, `#kapi-css/<ruta>.css`, que `package.json#imports` resuelve al archivo real solo bajo la
// condición `kapi-css` y a un módulo vacío por defecto. Así una app sin la condición queda igual que
// antes (todo en `styles.css`) y una con la condición baja solo el CSS de lo que importa.
// Acá vive la lógica pura; `css-modules.mjs` la aplica a dist y `vite.css.config.ts` arma los CSS.
import { posix } from "node:path";

/** Prefijo de los imports de CSS en dist (ver `imports` en package.json). */
export const CSS_IMPORT_PREFIX = "#kapi-css/";

const CSS_SIDE_EFFECT = /^\s*import\s+["'](\.{1,2}\/[^"']+\.css)["'];?\s*$/gm;

/** Imports de CSS relativos de un módulo fuente (`import "./KapiSelect.css";`), en orden. */
export const cssImportsOf = (source) => [...source.matchAll(CSS_SIDE_EFFECT)].map((m) => m[1]);

/**
 * Ruta del CSS relativa a `src` ("components/inputs/KapiSelect.css") a partir del módulo que lo
 * importa ("components/inputs/KapiSelect.tsx") y del especificador ("./KapiSelect.css").
 */
export const cssPathFrom = (modulePath, specifier) =>
  posix.normalize(posix.join(posix.dirname(modulePath), specifier));

/**
 * La base (tokens, reset, gate de movimiento, primitivas y estilos compartidos). No viaja con ningún
 * módulo: el barrel que la importa en src solo reexporta, y el bundler lo descarta junto con su
 * import. La app la importa explícita, `@kapiuara/ui/base.css`, en lugar de `styles.css`.
 */
export const BASE_CSS = "styles/index.css";

/** Nombre de entrada del build de CSS: la ruta sin extensión ("components/inputs/KapiSelect"); la base es "base". */
export const cssEntryName = (cssPath) => (cssPath === BASE_CSS ? "base" : cssPath.replace(/\.css$/, ""));

const LEADING = /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n))*\s*(?:(["'])use client\1;?\s*)?/;

/**
 * Agrega los imports `#kapi-css/…` al módulo de dist, después de los comentarios iniciales y de la
 * directiva "use client" (que tiene que seguir siendo la primera sentencia). Idempotente.
 */
export const withCssImports = (code, cssPaths) => {
  const lines = cssPaths
    .map((p) => `import "${CSS_IMPORT_PREFIX}${p}";`)
    .filter((line) => !code.includes(line));
  if (lines.length === 0) return code;
  const head = code.match(LEADING)?.[0] ?? "";
  const sep = head === "" || head.endsWith("\n") ? "" : "\n";
  return `${head}${sep}${lines.join("\n")}\n${code.slice(head.length)}`;
};

/**
 * Qué falta en dist: módulos cuyo fuente importa CSS pero no llevan su `#kapi-css/…`, o CSS sin
 * archivo emitido. `modules`: ruta de dist → { code, css: rutas relativas a src }.
 */
export const missingCssPieces = (modules, emitted) => {
  const problems = [];
  for (const [path, { code, css }] of Object.entries(modules)) {
    for (const p of css) {
      if (!code.includes(`import "${CSS_IMPORT_PREFIX}${p}";`))
        problems.push(`${path}: falta el import de ${p}`);
      if (!emitted.has(p)) problems.push(`${path}: no se emitió dist/css/${p}`);
    }
  }
  return problems;
};
