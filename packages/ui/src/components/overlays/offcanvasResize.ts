// Lógica pura del redimensionado de KapiOffcanvas (ancho por arrastre). Sin React ni DOM.
import type { OffcanvasSide } from "./offcanvasSide";
import { isKapiWidthName, KAPI_WIDTH_PX, type KapiWidth } from "../scaleLogic";

export const DEFAULT_OFFCANVAS_MIN_WIDTH = 320;
/** Tope de respaldo cuando no hay viewport disponible (SSR). */
export const FALLBACK_OFFCANVAS_MAX_WIDTH = 960;
/** Paso de teclado en px. */
export const OFFCANVAS_RESIZE_STEP = 16;

/** Acota `width` a [min, max]. Si min > max gana min. */
export const clampOffcanvasWidth = (width: number, min: number, max: number): number =>
  Math.round(Math.max(min, Math.min(max, width)));

/** Máximo efectivo: el pedido, o el 90 % del viewport, o el respaldo. */
export const resolveMaxWidth = (maxWidth: number | undefined, viewportWidth?: number): number => {
  if (typeof maxWidth === "number" && Number.isFinite(maxWidth)) return maxWidth;
  if (typeof viewportWidth === "number" && viewportWidth > 0) return Math.round(viewportWidth * 0.9);
  return FALLBACK_OFFCANVAS_MAX_WIDTH;
};

/**
 * Ancho resultante de arrastrar el borde interno. `right`: mover a la izquierda agranda;
 * `left`: mover a la derecha agranda. top/bottom no redimensionan: devuelve el ancho inicial.
 */
export const widthFromDrag = (
  side: OffcanvasSide,
  startWidth: number,
  startClientX: number,
  currentClientX: number,
  min: number,
  max: number
): number => {
  if (side === "right") return clampOffcanvasWidth(startWidth + (startClientX - currentClientX), min, max);
  if (side === "left") return clampOffcanvasWidth(startWidth + (currentClientX - startClientX), min, max);
  return startWidth;
};

/**
 * Teclado sobre el separador. Flechas horizontales según el lado (en `right`, ArrowLeft agranda;
 * en `left`, ArrowRight agranda); ArrowUp agranda y ArrowDown achica. Otra tecla: sin cambio (null).
 */
export const stepOffcanvasWidth = (
  side: OffcanvasSide,
  width: number,
  key: string,
  min: number,
  max: number,
  step: number = OFFCANVAS_RESIZE_STEP
): number | null => {
  if (side !== "left" && side !== "right") return null;
  const grow = side === "right" ? "ArrowLeft" : "ArrowRight";
  const shrink = side === "right" ? "ArrowRight" : "ArrowLeft";
  if (key === grow || key === "ArrowUp") return clampOffcanvasWidth(width + step, min, max);
  if (key === shrink || key === "ArrowDown") return clampOffcanvasWidth(width - step, min, max);
  return null;
};

/**
 * Número inicial desde el ancho pedido: un nombre de la escala da sus px (`"md"` → 880), un número o
 * un string en px pasan; cualquier otro string (`"full"`, `"40rem"`) cae al respaldo.
 */
export const resolveInitialWidth = (width: KapiWidth | undefined, fallback: number): number => {
  if (typeof width === "number") return Number.isFinite(width) ? width : fallback;
  if (isKapiWidthName(width)) return KAPI_WIDTH_PX[width];
  if (typeof width === "string") {
    const t = width.trim();
    const m = /^(\d+(?:\.\d+)?)(px)?$/.exec(t);
    return m ? Number(m[1]) : fallback;
  }
  return fallback;
};
