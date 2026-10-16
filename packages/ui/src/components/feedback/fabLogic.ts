export type FabPosition = { x: number; y: number };
export type FabSize = { width: number; height: number };
export type FabViewport = { width: number; height: number };

/** Mantiene el FAB completo dentro del viewport (con margen). Si no entra, pega arriba/izquierda. */
export const clampFabPosition = (
  pos: FabPosition,
  size: FabSize,
  viewport: FabViewport,
  margin = 8
): FabPosition => {
  const maxX = Math.max(margin, viewport.width - size.width - margin);
  const maxY = Math.max(margin, viewport.height - size.height - margin);
  return {
    x: Math.min(Math.max(margin, pos.x), maxX),
    y: Math.min(Math.max(margin, pos.y), maxY)
  };
};

/** Umbral (px, Manhattan) a partir del cual un gesto cuenta como arrastre y no como click. */
export const FAB_DRAG_THRESHOLD = 3;
export const isDragMove = (dx: number, dy: number, threshold = FAB_DRAG_THRESHOLD): boolean =>
  Math.abs(dx) + Math.abs(dy) > threshold;
