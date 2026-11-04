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

/** Hacia dónde abre el panel del FAB: arriba o abajo, alineado al borde de inicio o de fin del botón. */
export type FabPanelPlacement = "up-end" | "up-start" | "down-end" | "down-start";

/**
 * Lado del panel según dónde está el botón (sirve también después de arrastrarlo): abre hacia la mitad
 * vertical con más lugar y se alinea al borde del botón más cercano al de la ventana.
 */
export const fabPanelPlacement = (
  rect: { left: number; top: number; width: number; height: number },
  viewport: FabViewport
): FabPanelPlacement => {
  const up = rect.top + rect.height / 2 > viewport.height / 2;
  const end = rect.left + rect.width / 2 > viewport.width / 2;
  return `${up ? "up" : "down"}-${end ? "end" : "start"}`;
};
