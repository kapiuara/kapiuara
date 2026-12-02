// Pure layout helpers for KapiSplitModal. No React, no DOM: this is what gets tested.
import { toCssWidth } from "./dialogUtils";
import type { KapiWidth } from "../scaleLogic";

export type KapiSplitModalSide = "left" | "right";

export const DEFAULT_ASIDE_WIDTH = "380px";

/** DOM order of the two panels: `left` = [aside | main], `right` = [main | aside]. */
export const resolvePanelOrder = (
  side: KapiSplitModalSide = "left"
): ["aside", "main"] | ["main", "aside"] => (side === "right" ? ["main", "aside"] : ["aside", "main"]);

/** Aside width as a CSS length (a name → its token, number → px, numeric string → px, other strings untouched). */
export const resolveAsideWidth = (width: KapiWidth | undefined): string =>
  toCssWidth(width, DEFAULT_ASIDE_WIDTH);

/** Class list of the split row (side modifier included). */
export const splitModalClasses = (side: KapiSplitModalSide = "left"): string =>
  `kapi-splitmodal kapi-splitmodal--${side === "right" ? "right" : "left"}`;
