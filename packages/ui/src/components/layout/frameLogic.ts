import { resolveWidth, type KapiWidth, type KapiWidthName } from "../scaleLogic";

export type { KapiWidthName };

/**
 * Maximum width of a column: a name of the shared scale, `"full"` (no limit), a number (px) or any
 * CSS length (`"70ch"`, `"var(--mi-ancho)"`) as the escape hatch. The same values as `KapiWidth`.
 */
export type KapiContentWidth = KapiWidth;

/**
 * The CSS value of a column width: a name becomes its token, a number becomes px, any other string
 * passes through. `"full"` and `undefined` give `undefined`: no limit, nothing to write.
 */
export const resolveContentWidth = (width: KapiContentWidth | undefined): string | undefined =>
  width === "full" ? undefined : resolveWidth(width);
