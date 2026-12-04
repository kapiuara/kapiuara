import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type CatalogRoute = { group: string; section: string };

// Sin `new URL(...)`: bajo vitest + jsdom, `URL` es el de jsdom y fileURLToPath lo rechaza.
const CATALOG_FILE = join(dirname(fileURLToPath(import.meta.url)), "../demo/catalog.tsx");

// Un grupo abre con `{ id, label, icon`; una sección con `{ id, label` (sin icon).
// A group may carry a `shortLabel` (the phone bar's label) between `label` and `icon`.
const GROUP_RE = /\{\s*id: "([^"]+)",\s*label: "[^"]*",\s*(?:shortLabel: "[^"]*",\s*)?icon:/g;
const SECTION_RE = /\{\s*id: "([^"]+)",\s*label: "[^"]*"(?!,\s*(?:shortLabel: "[^"]*",\s*)?icon:)/g;

/**
 * Rutas `#/grupo/seccion` leídas del texto de `demo/catalog.tsx` (no se importa: arrastraría
 * React y el CSS al runner). Una sección nueva del catálogo entra sola a la regresión visual.
 */
export const readCatalogRoutes = (source = readFileSync(CATALOG_FILE, "utf8")): CatalogRoute[] => {
  const body = source.slice(source.indexOf("export const CATALOG"));
  const groups = [...body.matchAll(GROUP_RE)];
  return groups.flatMap((match, i) => {
    const slice = body.slice(match.index + match[0].length, groups[i + 1]?.index ?? body.length);
    return [...slice.matchAll(SECTION_RE)].map((s) => ({ group: match[1]!, section: s[1]! }));
  });
};

/**
 * Rutas con una carga simulada al montar: el spec espera este texto antes de capturar. Una clave
 * que ya no es una ruta del catálogo la detecta `catalogRoutes.test.ts`.
 */
export const READY_TEXT: Readonly<Record<string, string>> = {
  "pantallas/personas": "Marcos Díaz",
  // Vista cargada bajo demanda (chunk propio): se espera a la tabla de props.
  "fundamentos/props": "Por defecto"
};
