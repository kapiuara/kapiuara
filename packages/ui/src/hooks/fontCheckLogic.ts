/**
 * Chequeo de tipografías en desarrollo: qué familias de una pila `font-family` hay que mirar y qué
 * aviso dar si ninguna cargó. Puro; lo usa `useFontCheck`, que pone el `document.fonts`. Interno.
 */

/** Familias genéricas (y alias del sistema): las resuelve el navegador, nunca faltan. */
const GENERIC_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "math",
  "emoji",
  "fangsong",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "-apple-system",
  "blinkmacsystemfont",
  "inherit",
  "initial",
  "unset",
  "revert"
]);

/** Las familias de la fuente por defecto de la librería (`@kapiuara/ui/fonts.css`). */
const LIBRARY_DEFAULT_FAMILIES = new Set(["Roboto Variable", "Roboto"]);

/** `"Roboto Variable", 'Roboto', system-ui` → `["Roboto Variable", "Roboto", "system-ui"]`. */
export const parseFontFamilyList = (value: string): string[] => {
  const out: string[] = [];
  let current = "";
  let quote: string | null = null;
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ",") {
      out.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current);
  return out.map((f) => f.trim().replace(/\s+/g, " ")).filter((f) => f !== "");
};

const isGeneric = (family: string) => GENERIC_FAMILIES.has(family.toLowerCase());

/**
 * Las familias con nombre que el navegador intenta ANTES de la primera genérica. Las de después
 * nunca se usan (la genérica siempre resuelve), así que no se chequean: la pila del sistema
 * (`system-ui, …, "Segoe UI", sans-serif`) no avisa en Linux por no tener Segoe.
 */
export const familiesToCheck = (stack: string): string[] => {
  const named: string[] = [];
  for (const family of parseFontFamilyList(stack)) {
    if (isGeneric(family)) break;
    named.push(family);
  }
  return named;
};

/**
 * Las familias de la pila si NINGUNA está disponible (el texto sale en la genérica), o `null`.
 * Con una que cargó alcanza: la segunda de una pila es un respaldo legítimo. Un chequeo que tira
 * (nombre que el navegador no acepta) cuenta como disponible: este aviso nunca miente.
 */
export const missingFontFamilies = (
  stack: string,
  isAvailable: (family: string) => boolean
): string[] | null => {
  const families = familiesToCheck(stack);
  if (families.length === 0) return null;
  for (const family of families) {
    try {
      if (isAvailable(family)) return null;
    } catch {
      return null;
    }
  }
  return families;
};

/** Texto del aviso, en español, con el token, las familias y cómo cargarlas. */
export const fontWarningMessage = (token: string, families: readonly string[]): string => {
  const names = families.map((f) => `"${f}"`).join(", ");
  const libraryDefault = families.some((f) => LIBRARY_DEFAULT_FAMILIES.has(f));
  const how = libraryDefault
    ? "Es la fuente por defecto de la librería: importa `@kapiuara/ui/fonts.css` (y el paquete opcional `@fontsource-variable/roboto`), o elige otra familia en `brandTheme.font`."
    : "Cárgala en la app (un `@font-face` propio o un paquete de fontsource) y revisa que el nombre coincida EXACTO con el que registra: `@fontsource-variable/x` registra «X Variable», no «X».";
  return (
    `KapiRoot: la tipografía de ${token} (${names}) no está cargada y el texto sale en la fuente ` +
    `genérica del sistema. ${how} Este aviso es sólo en desarrollo.`
  );
};
