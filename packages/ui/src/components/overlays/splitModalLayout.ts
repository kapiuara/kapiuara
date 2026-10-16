// Pure layout helpers for CapySplitModal. No React, no DOM: this is what gets tested.
import { toCssSize } from "./dialogUtils";

export type CapySplitModalSide = "left" | "right";

export const DEFAULT_ASIDE_WIDTH = "380px";

/** DOM order of the two panels: `left` = [aside | main], `right` = [main | aside]. */
export const resolvePanelOrder = (
  side: CapySplitModalSide = "left"
): ["aside", "main"] | ["main", "aside"] => (side === "right" ? ["main", "aside"] : ["aside", "main"]);

/** Aside width as a CSS length (number → px, numeric string → px, other strings untouched). */
export const resolveAsideWidth = (width: number | string | undefined): string =>
  toCssSize(width, DEFAULT_ASIDE_WIDTH);

/** Class list of the split row (side modifier included). */
export const splitModalClasses = (side: CapySplitModalSide = "left"): string =>
  `capy-splitmodal capy-splitmodal--${side === "right" ? "right" : "left"}`;
