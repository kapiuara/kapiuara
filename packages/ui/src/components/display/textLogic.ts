import { isFamilyTone, type KapiToneName } from "../tone";

/** Escala tipográfica de la librería: cada valor es el token `--kapi-fs-<valor>`. */
export type KapiTextSize =
  "3xs" | "2xs" | "xs" | "sm" | "base" | "body" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl";

/** Color de un texto: cualquier `KapiTone` o una familia propia de la app. */
export type KapiTextTone = KapiToneName;

/** Peso de la letra: 400, 500, 600 y 700. */
export type KapiTextWeight = "regular" | "medium" | "semibold" | "bold";

/** Alineación del texto dentro de su caja. */
export type KapiTextAlign = "start" | "center" | "end" | "justify";

/** Nivel de un título (`h1` a `h6`). */
export type KapiTitleLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Tamaño visual que trae cada nivel de título si no se pide otro. */
export const TITLE_DEFAULT_SIZE: Record<KapiTitleLevel, KapiTextSize> = {
  1: "4xl",
  2: "3xl",
  3: "2xl",
  4: "xl",
  5: "lg",
  6: "md"
};

/**
 * Cómo parte una palabra que no entra: `word` sólo la que no cabe en su renglón (una URL larga en un
 * texto), `all` en cualquier carácter (una URL o un hash en una celda de tabla, donde `word` no baja
 * el ancho mínimo de la celda y la tabla se ensancha igual).
 */
export type KapiTextBreak = "word" | "all";

/**
 * Interlineado de la escala (`--kapi-lh-*`): `tight` para títulos y rótulos, `normal` para la
 * interfaz, `relaxed` para la prosa y `loose` para la lectura larga de un texto normativo.
 */
export type KapiTextLeading = "tight" | "normal" | "relaxed" | "loose";

type TextLook = {
  wordBreak?: KapiTextBreak | undefined;
  mono?: boolean | undefined;
  keepLineBreaks?: boolean | undefined;
  leading?: KapiTextLeading | undefined;
  size?: KapiTextSize | undefined;
  tone?: KapiTextTone | undefined;
  muted?: boolean | undefined;
  weight?: KapiTextWeight | undefined;
  align?: KapiTextAlign | undefined;
  truncate?: boolean | number | undefined;
};

/**
 * Cuántas líneas se muestran antes de cortar, sólo cuando son MÁS de una: una línea (`true` o `1`) se
 * resuelve con `text-overflow` y no necesita la custom property.
 */
export const truncateLines = (truncate: boolean | number | undefined): number | undefined =>
  typeof truncate === "number" && truncate > 1 ? truncate : undefined;

/**
 * Clases de la familia de texto (`KapiText`, `KapiTitle`, `KapiAnchor`). Sin props, la base sola: el
 * texto hereda tamaño, color y peso de donde esté. `tone` gana sobre `muted`.
 */
export const textClasses = ({
  size,
  tone,
  muted,
  weight,
  align,
  truncate,
  wordBreak,
  mono,
  keepLineBreaks,
  leading
}: TextLook): string[] =>
  [
    "kapi-text",
    size !== undefined && `kapi-text--${size}`,
    tone !== undefined
      ? `kapi-text--tone-${isFamilyTone(tone) ? "family" : tone}`
      : muted === true && "kapi-text--muted",
    weight !== undefined && `kapi-text--w-${weight}`,
    align !== undefined && `kapi-text--align-${align}`,
    wordBreak !== undefined && `kapi-text--break-${wordBreak}`,
    mono === true && "kapi-text--mono",
    keepLineBreaks === true && "kapi-text--pre-line",
    leading !== undefined && `kapi-text--lh-${leading}`,
    truncateLines(truncate) !== undefined
      ? "kapi-text--clamp"
      : truncate !== undefined && truncate !== false && truncate !== 0 && "kapi-text--truncate"
  ].filter((c): c is string => typeof c === "string");
