// Directiva "use client" para React Server Components. Va en cada módulo de dist que importa
// react (componentes y hooks); la lógica pura y el barrel quedan sin ella, así un Server
// Component puede importar helpers y tipos, y el bundler respeta la directiva de cada módulo
// al seguir los re-exports del barrel.
export const USE_CLIENT = '"use client";';

const REACT_IMPORT = /^react(-dom)?($|\/)/;

/** ¿El módulo (por sus imports) debe llevar la directiva? */
export const needsUseClient = (imports) => imports.some((id) => REACT_IMPORT.test(id));

const IMPORTS_REACT = /\bfrom\s*["']react(-dom)?(\/[^"']*)?["']|\bimport\s*["']react(-dom)?(\/[^"']*)?["']/;
const LEADING_COMMENTS = /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n))*\s*/;

/** Archivos (ruta → código) que importan react pero no abren con la directiva. */
export const missingUseClient = (files) =>
  Object.entries(files)
    .filter(([, code]) => IMPORTS_REACT.test(code))
    .filter(([, code]) => !code.replace(LEADING_COMMENTS, "").startsWith(USE_CLIENT))
    .map(([path]) => path);
