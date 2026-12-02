// Pure per-side logic for KapiOffcanvas (opening edge). No React or DOM.
import { toCssSize, toCssWidth } from "./dialogUtils";
import type { KapiWidth } from "../scaleLogic";
import type { PushTransform } from "./offcanvasStack";

export type OffcanvasSide = "right" | "left" | "top" | "bottom";

/**
 * Borde de `KapiOffcanvas`: los físicos, o los lógicos `start`/`end` que siguen la dirección del
 * texto (`start` = izquierda en LTR y derecha en RTL).
 */
export type KapiOffcanvasSide = OffcanvasSide | "start" | "end";

export const DEFAULT_OFFCANVAS_SIDE: OffcanvasSide = "right";
/** Cross-size of a top/bottom panel when `height` is omitted. */
export const DEFAULT_OFFCANVAS_HEIGHT = "60vh";

const SIDES: readonly OffcanvasSide[] = ["right", "left", "top", "bottom"];

/** Unknown / missing values fall back to the default edge (right). */
export const normalizeSide = (side: unknown): OffcanvasSide =>
  SIDES.includes(side as OffcanvasSide) ? (side as OffcanvasSide) : DEFAULT_OFFCANVAS_SIDE;

/**
 * Resolves a logical edge to a physical one for the text direction: `start` is left in LTR and
 * right in RTL, `end` the opposite. Physical edges pass through; unknown values fall back to the
 * default edge (right), like `normalizeSide`.
 */
export const resolveOffcanvasSide = (side: unknown, dir: "ltr" | "rtl"): OffcanvasSide => {
  if (side === "start") return dir === "rtl" ? "right" : "left";
  if (side === "end") return dir === "rtl" ? "left" : "right";
  return normalizeSide(side);
};

/** left/right panels slide on the X axis and are sized by `width`. */
export const isHorizontalSide = (side: OffcanvasSide): boolean => side === "left" || side === "right";

/**
 * Value for the `data-side` attribute. The default edge (right) emits NO attribute so
 * its markup and CSS path stay exactly as they were before `side` existed.
 */
export const sideDataAttr = (side: OffcanvasSide): OffcanvasSide | undefined =>
  side === DEFAULT_OFFCANVAS_SIDE ? undefined : side;

/**
 * Which CSS variable carries the panel's cross-size, and its value:
 * left/right use `width` (`--kapi-offc-width`); top/bottom use `height` (`--kapi-offc-height`)
 * and ignore `width` altogether.
 */
export const sizeVar = (
  side: OffcanvasSide,
  width: KapiWidth | undefined,
  height: number | string | undefined,
  defaultWidth: string
): { name: "--kapi-offc-width" | "--kapi-offc-height"; value: string } =>
  isHorizontalSide(side)
    ? { name: "--kapi-offc-width", value: toCssWidth(width, defaultWidth) }
    : { name: "--kapi-offc-height", value: toCssSize(height, DEFAULT_OFFCANVAS_HEIGHT) };

/**
 * Adapts the stack push (computed for the right edge: shrink + shift LEFT) per side.
 * - right: unchanged.
 * - left: mirrored X shift (panel peeks out to the right as it is pushed back).
 * - top/bottom: no push (vertical stacking is out of scope); the panel stays put.
 */
export const pushForSide = (side: OffcanvasSide, push: PushTransform): PushTransform => {
  switch (side) {
    case "right":
      return push;
    case "left":
      return { scale: push.scale, translateX: push.translateX === 0 ? 0 : -push.translateX };
    case "top":
    case "bottom":
      return { scale: 1, translateX: 0 };
  }
};
