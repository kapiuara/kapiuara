import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export type CatalogRoute = { group: string; section: string };

const CATALOG_FILE = fileURLToPath(new URL("../demo/catalog.tsx", import.meta.url));

// Un grupo abre con `{ id, label, icon`; una sección con `{ id, label` (sin icon).
const GROUP_RE = /\{\s*id: "([^"]+)",\s*label: "[^"]*",\s*icon:/g;
const SECTION_RE = /\{\s*id: "([^"]+)",\s*label: "[^"]*"(?!,\s*icon:)/g;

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
