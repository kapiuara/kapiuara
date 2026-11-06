// Declaraciones publicables. `tsc` emite los `.d.ts` con los especificadores del fuente: relativos sin
// extensión (`export * from "./components/inputs"`) e imports de CSS (`import "./KapiSelect.css"`).
// Con `moduleResolution: bundler` resuelven, pero con `node16`/`nodenext` un relativo sin extensión no
// resuelve y el paquete queda sin ningún export; y un import de CSS en un `.d.ts` exige a la app tipos
// para `*.css`. Acá vive la lógica pura; `fix-dts.mjs` la aplica a dist después de `tsc`.

const RELATIVE = /(\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)(["'])(\.{1,2}(?:\/[^"']*)?)\2/gm;
const CSS_IMPORT = /^[ \t]*import\s+["'][^"']+\.css["'];?[ \t]*\r?\n?/gm;
const HAS_EXTENSION = /\.(?:[cm]?js|json)$/;
const ANY_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)(["'])([^"']+)\1/gm;

/** El `.d.ts` sin sus imports de CSS (no declaran nada: solo existen para el bundler del fuente). */
export const withoutCssImports = (code) => code.replace(CSS_IMPORT, "");

/**
 * Reescribe cada especificador relativo sin extensión con lo que devuelve `resolve(specifier)`
 * (`"./x"` → `"./x.js"` o `"./x/index.js"`); si devuelve `null` lo deja igual. Los que ya traen
 * extensión y los de paquetes no se tocan.
 */
export const withJsExtensions = (code, resolve) =>
  code.replace(RELATIVE, (match, lead, quote, specifier) => {
    if (HAS_EXTENSION.test(specifier)) return match;
    const resolved = resolve(specifier);
    return resolved ? `${lead}${quote}${resolved}${quote}` : match;
  });

/** Especificadores relativos que siguen sin extensión (los que `withJsExtensions` no pudo resolver). */
export const extensionlessSpecifiers = (code) =>
  [...code.matchAll(RELATIVE)].map((m) => m[3]).filter((specifier) => !HAS_EXTENSION.test(specifier));

/**
 * Paquetes que importa el `.d.ts` (sin subpath, sin repetir): `"react/jsx-runtime"` → `"react"`,
 * `"@scope/name/x"` → `"@scope/name"`. Relativos y módulos `node:` no cuentan. `fix-dts.mjs` exige
 * que cada uno sea dependencia o peer: un tipo importado de una devDependency no le resuelve a la app.
 */
export const packageSpecifiers = (code) => [
  ...new Set(
    [...code.matchAll(ANY_SPECIFIER)]
      .map((m) => m[2])
      .filter((specifier) => !specifier.startsWith(".") && !specifier.startsWith("node:"))
      .map((specifier) =>
        specifier
          .split("/")
          .slice(0, specifier.startsWith("@") ? 2 : 1)
          .join("/")
      )
  )
];
