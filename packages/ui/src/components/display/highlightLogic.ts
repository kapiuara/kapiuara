/** A piece of the text: either part of a match or the text between matches. */
export type KapiHighlightSegment = {
  /** The piece of text. Never empty. */
  text: string;
  /** `true` when this piece is one of the occurrences of the query. */
  match: boolean;
};

/** How `splitByQuery` compares the query with the text. */
export type KapiHighlightOptions = {
  /** Tells upper and lower case apart. @default false */
  caseSensitive?: boolean | undefined;
  /** Tells `á` from `a` (and `ñ` from `n`). @default false */
  accentSensitive?: boolean | undefined;
  /** Marks each whitespace-separated word of the query, in any order, instead of the whole phrase. @default false */
  words?: boolean | undefined;
};

/** Combining marks left by NFD: what an accent becomes once separated from its letter. */
const MARKS = /[\u0300-\u036f]/g;

/** One character of the text as the comparison sees it (may be empty: a lone combining mark). */
const foldChar = (char: string, caseSensitive: boolean, accentSensitive: boolean): string => {
  let out = accentSensitive ? char : char.normalize("NFD").replace(MARKS, "");
  if (!caseSensitive) out = out.toLowerCase();
  // `İ`.toLowerCase() is `i` + a combining dot: strip it again so it compares as `i`.
  return accentSensitive ? out : out.normalize("NFD").replace(MARKS, "");
};

const fold = (text: string, caseSensitive: boolean, accentSensitive: boolean): string => {
  let out = "";
  for (const char of text) out += foldChar(char, caseSensitive, accentSensitive);
  return out;
};

/**
 * Splits `text` into the pieces that match `query` and the ones that do not, left to right.
 *
 * The query is matched LITERALLY, never as a regular expression. That is the whole reason this is
 * a function and not an inline `split`: search boxes get `(`, `*` and `?` typed into them all the
 * time, and building a `RegExp` from user input either throws or silently matches something else.
 *
 * By default case and accents are ignored (`tramite` marks `Trámite`): a Spanish search box cannot
 * ask the user to type the accents. The marked pieces are always the ORIGINAL text. With `words`
 * each word of the query is marked on its own, the longest one winning where two start together.
 *
 * Returns one non-matching segment for the whole text when the query is empty, and an empty list
 * for an empty text, so the caller never has to special-case either.
 */
export const splitByQuery = (
  text: string,
  query: string,
  { caseSensitive = false, accentSensitive = false, words = false }: KapiHighlightOptions = {}
): KapiHighlightSegment[] => {
  if (text === "") return [];
  const needles = (words ? query.split(/\s+/) : [query])
    .map((q) => fold(q, caseSensitive, accentSensitive))
    .filter((q) => q !== "")
    // Longest first: where two words start at the same place, the longer one is the match.
    .sort((a, b) => b.length - a.length);
  if (needles.length === 0) return [{ text, match: false }];

  // The folded text, and for each folded unit the index of the original unit it came from.
  let pajar = "";
  const origin: number[] = [];
  for (let i = 0; i < text.length;) {
    const char = String.fromCodePoint(text.codePointAt(i) ?? 0);
    const chunk = foldChar(char, caseSensitive, accentSensitive);
    for (let k = 0; k < chunk.length; k++) origin.push(i);
    pajar += chunk;
    i += char.length;
  }
  /** Original index right after the folded unit `end - 1`, swallowing trailing combining marks. */
  const originalEnd = (end: number): number => {
    const last = origin[end - 1] ?? text.length - 1;
    let after = last + String.fromCodePoint(text.codePointAt(last) ?? 0).length;
    while (after < text.length && foldChar(text.charAt(after), caseSensitive, accentSensitive) === "")
      after++;
    return after;
  };

  const out: KapiHighlightSegment[] = [];
  let desde = 0; // original index already emitted
  let at = 0; // folded index to search from
  while (at < pajar.length) {
    let found = -1;
    let length = 0;
    for (const needle of needles) {
      const i = pajar.indexOf(needle, at);
      if (i !== -1 && (found === -1 || i < found)) {
        found = i;
        length = needle.length;
      }
    }
    if (found === -1) break;
    // `Math.max`: a match that starts inside a character already marked (one whose folded form is
    // longer than one unit) must not repeat it.
    const start = Math.max(origin[found] ?? text.length, desde);
    const end = originalEnd(found + length);
    at = found + length;
    if (end <= start) continue;
    if (start > desde) out.push({ text: text.slice(desde, start), match: false });
    out.push({ text: text.slice(start, end), match: true });
    desde = end;
  }

  if (desde < text.length) out.push({ text: text.slice(desde), match: false });
  return out;
};
