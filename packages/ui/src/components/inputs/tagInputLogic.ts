// Lógica pura de KapiuaraTagInput (sin React): se testea acá, no en el markup.

/** Separadores de etiquetas: coma y salto de línea. */
const SEPARATOR = /[,\r\n]/;
const SEPARATORS = /[,\r\n]+/;

export type TagRejection =
  { tag: string; reason: "invalid"; message: string } | { tag: string; reason: "duplicate" | "max" };

export type AddTagsOptions = {
  /** Mensaje de error si el texto no es válido; `null` (o `""`) si lo es: sólo un mensaje no vacío rechaza. */
  validate?: ((tag: string) => string | null) | undefined;
  /** Tope de etiquetas. */
  maxTags?: number | undefined;
  /** Deja repetir etiquetas. Default `false`. */
  allowDuplicates?: boolean | undefined;
  /** Al comparar duplicados, distingue mayúsculas. Default `false`. */
  caseSensitive?: boolean | undefined;
};

/** ¿El texto tiene una coma o un salto de línea? */
export const hasSeparator = (text: string): boolean => SEPARATOR.test(text);

/** Parte un texto en etiquetas: corta en comas y saltos de línea, recorta y descarta las vacías. */
export const splitTags = (text: string): string[] =>
  text
    .split(SEPARATORS)
    .map((t) => t.trim())
    .filter(Boolean);

/** Lo escrito hasta el último separador son etiquetas terminadas; lo que sigue queda como borrador. */
export const splitDraft = (text: string): { complete: string[]; tail: string } => {
  const parts = text.split(SEPARATOR);
  const tail = (parts.pop() ?? "").trimStart();
  return { complete: parts.map((t) => t.trim()).filter(Boolean), tail };
};

/** Reemplaza el rango `[start, end)` de `text` por `insert` (lo que hace un pegado sobre una selección). */
export const spliceText = (text: string, start: number, end: number, insert: string): string =>
  text.slice(0, start) + insert + text.slice(end);

/**
 * Suma candidatos a la lista sin mutarla. Cada uno se recorta; los vacíos se ignoran y los demás se
 * rechazan por duplicado (sin distinguir mayúsculas salvo `caseSensitive`), inválido (`validate`) o tope
 * (`maxTags`), en ese orden de chequeo: tope, duplicado, validación.
 */
export const addTags = (
  values: ReadonlyArray<string>,
  candidates: ReadonlyArray<string>,
  { validate, maxTags, allowDuplicates = false, caseSensitive = false }: AddTagsOptions = {}
): { values: string[]; rejected: TagRejection[] } => {
  const key = (t: string) => (caseSensitive ? t : t.toLocaleLowerCase());
  const next = [...values];
  const seen = new Set(next.map(key));
  const rejected: TagRejection[] = [];
  for (const raw of candidates) {
    const tag = raw.trim();
    if (!tag) continue;
    if (maxTags !== undefined && next.length >= maxTags) {
      rejected.push({ tag, reason: "max" });
      continue;
    }
    if (!allowDuplicates && seen.has(key(tag))) {
      rejected.push({ tag, reason: "duplicate" });
      continue;
    }
    // "" cuenta como válido: sólo un mensaje no vacío rechaza.
    const message = validate?.(tag) || null;
    if (message !== null) {
      rejected.push({ tag, reason: "invalid", message });
      continue;
    }
    next.push(tag);
    seen.add(key(tag));
  }
  return { values: next, rejected };
};

/** Quita la etiqueta en `index` sin mutar (fuera de rango devuelve una copia igual). */
export const removeTagAt = (values: ReadonlyArray<string>, index: number): string[] =>
  values.filter((_, i) => i !== index);
