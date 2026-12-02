/** Named widths of the shared scale (`--kapi-width-sm` … `--kapi-width-xl` in `@kapiuara/tokens`). */
export type KapiWidthName = "sm" | "md" | "lg" | "xl";

/**
 * Maximum width of a column: a name of the shared scale, `"full"` (no limit), a number (px) or any
 * CSS length (`"70ch"`, `"var(--mi-ancho)"`) as the escape hatch.
 */
export type KapiContentWidth = KapiWidthName | "full" | number | (string & {});

const NAMED: ReadonlySet<string> = new Set<KapiWidthName>(["sm", "md", "lg", "xl"]);

/**
 * The CSS value of a column width: a name becomes its token, a number becomes px, any other string
 * passes through. `"full"` and `undefined` give `undefined`: no limit, nothing to write.
 */
export const resolveContentWidth = (width: KapiContentWidth | undefined): string | undefined => {
  if (width === undefined || width === "full") return undefined;
  if (typeof width === "number") return `${width}px`;
  return NAMED.has(width) ? `var(--kapi-width-${width})` : width;
};
