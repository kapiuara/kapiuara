// Pure layout helpers for KapiSplitModal. No React, no DOM: this is what gets tested.
import { toCssSize } from "./dialogUtils";

export type KapiSplitModalSide = "left" | "right";

export const DEFAULT_ASIDE_WIDTH = "380px";

/** DOM order of the two panels: `left` = [aside | main], `right` = [main | aside]. */
export const resolvePanelOrder = (
  side: KapiSplitModalSide = "left"
): ["aside", "main"] | ["main", "aside"] => (side === "right" ? ["main", "aside"] : ["aside", "main"]);

/** Aside width as a CSS length (number → px, numeric string → px, other strings untouched). */
export const resolveAsideWidth = (width: number | string | undefined): string =>
  toCssSize(width, DEFAULT_ASIDE_WIDTH);

/** Class list of the split row (side modifier included). */
export const splitModalClasses = (side: KapiSplitModalSide = "left"): string =>
  `kapi-splitmodal kapi-splitmodal--${side === "right" ? "right" : "left"}`;
