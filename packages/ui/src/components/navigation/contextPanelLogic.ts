/** Lógica pura de KapiuaraContextPanel (sin markup). */
import { clampOffcanvasWidth, widthFromDrag } from "../overlays/offcanvasResize";

export type KapiuaraContextPanelSide = "left" | "right";

/** Estado efectivo: el controlado gana; si no hay, el interno. */
export const resolveCollapsed = (controlled: boolean | undefined, internal: boolean): boolean =>
  controlled ?? internal;

/** Clases del `<aside>`: conserva siempre `kapiuara-ctxpanel--{side}` (el `order` no depende del estado). */
export const ctxPanelClasses = ({
  side = "left",
  collapsed = false,
  resizing = false,
  className
}: {
  side?: KapiuaraContextPanelSide;
  collapsed?: boolean;
  resizing?: boolean;
  className?: string;
}): string =>
  [
    "kapiuara-ctxpanel",
    side === "right" ? "kapiuara-ctxpanel--right" : "",
    collapsed ? "is-collapsed" : "",
    resizing ? "is-resizing" : "",
    className ?? ""
  ]
    .filter(Boolean)
    .join(" ");

/** El panel ofrece plegar sólo si el consumidor pasó alguna de las props de plegado. */
export const canCollapse = ({
  collapsed,
  defaultCollapsed,
  onCollapsedChange
}: {
  collapsed?: boolean | undefined;
  defaultCollapsed?: boolean | undefined;
  onCollapsedChange?: unknown;
}): boolean => collapsed !== undefined || defaultCollapsed !== undefined || onCollapsedChange !== undefined;

export const DEFAULT_CTXPANEL_WIDTH = 258;
export const DEFAULT_CTXPANEL_MIN_WIDTH = 200;
export const DEFAULT_CTXPANEL_MAX_WIDTH = 420;
/** Keyboard step in px. */
export const CTXPANEL_RESIZE_STEP = 16;

/** Clamp to [min, max]. */
export const clampCtxPanelWidth = (width: number, min: number, max: number): number =>
  clampOffcanvasWidth(width, min, max);

/** Width after dragging the inner edge: `left` grows to the right, `right` grows to the left. */
export const ctxPanelWidthFromDrag = (
  side: KapiuaraContextPanelSide,
  startWidth: number,
  startClientX: number,
  currentClientX: number,
  min: number,
  max: number
): number => widthFromDrag(side, startWidth, startClientX, currentClientX, min, max);

/** Arrow keys on the separator (left/right per side). Other keys: null (no change). */
export const stepCtxPanelWidth = (
  side: KapiuaraContextPanelSide,
  width: number,
  key: string,
  min: number,
  max: number,
  step: number = CTXPANEL_RESIZE_STEP
): number | null => {
  const grow = side === "right" ? "ArrowLeft" : "ArrowRight";
  const shrink = side === "right" ? "ArrowRight" : "ArrowLeft";
  if (key === grow) return clampCtxPanelWidth(width + step, min, max);
  if (key === shrink) return clampCtxPanelWidth(width - step, min, max);
  return null;
};
