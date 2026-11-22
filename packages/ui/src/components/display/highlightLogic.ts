/** A piece of the text: either part of a match or the text between matches. */
export type KapiHighlightSegment = {
  /** The piece of text. Never empty. */
  text: string;
  /** `true` when this piece is one of the occurrences of the query. */
  match: boolean;
};

/**
 * Splits `text` into the pieces that match `query` and the ones that do not, left to right.
 *
 * The query is matched LITERALLY, never as a regular expression. That is the whole reason this is
 * a function and not an inline `split`: search boxes get `(`, `*` and `?` typed into them all the
 * time, and building a `RegExp` from user input either throws or silently matches something else.
 *
 * Returns one non-matching segment for the whole text when the query is empty, and an empty list
 * for an empty text, so the caller never has to special-case either.
 */
export const splitByQuery = (text: string, query: string, caseSensitive = false): KapiHighlightSegment[] => {
  if (text === "") return [];
  if (query === "") return [{ text, match: false }];

  const aguja = caseSensitive ? query : query.toLowerCase();
  const pajar = caseSensitive ? text : text.toLowerCase();
  const out: KapiHighlightSegment[] = [];
  let desde = 0;

  for (;;) {
    const at = pajar.indexOf(aguja, desde);
    if (at === -1) break;
    if (at > desde) out.push({ text: text.slice(desde, at), match: false });
    out.push({ text: text.slice(at, at + query.length), match: true });
    // `query.length`, no `aguja.length`: con `caseSensitive: false` los dos miden igual en la
    // práctica, pero avanzar por la aguja ataría el recorte del texto ORIGINAL a la versión en
    // minúsculas, y hay letras cuyo `toLowerCase()` cambia de largo (`İ` → `i̇`, dos unidades).
    desde = at + query.length;
  }

  if (desde < text.length) out.push({ text: text.slice(desde), match: false });
  return out;
};
