// Lógica pura del origen de "crecimiento" (container-transform-lite).
// Sin React ni DOM real: es lo que se testea.

/** Coordenadas de viewport del centro del disparador. */
export type GrowOrigin = { x: number; y: number };

export type GrowRect = { left: number; top: number; width: number; height: number };

/** Centro de un rect (típicamente `getBoundingClientRect()` del botón disparador). */
export const rectCenter = (rect: GrowRect): GrowOrigin => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2
});

const clampTo = (value: number, max: number): number => Math.min(Math.max(value, 0), Math.max(max, 0));

/**
 * Expresa el punto (viewport) en coordenadas LOCALES a la tarjeta, acotado a
 * `[0, width] × [0, height]`: un disparador lejos de la tarjeta igual da un
 * `transform-origin` razonable (el borde más cercano).
 */
export const originWithinCard = (point: GrowOrigin, cardRect: GrowRect): { x: number; y: number } => ({
  x: clampTo(point.x - cardRect.left, cardRect.width),
  y: clampTo(point.y - cardRect.top, cardRect.height)
});
