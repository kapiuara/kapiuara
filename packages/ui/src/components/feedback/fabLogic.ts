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

/** Rincón físico del FAB: abajo/arriba (`b`/`t`) y derecha/izquierda (`r`/`l`). */
export type FabPhysicalCorner = "br" | "bl" | "tr" | "tl";
/** Rincón lógico: el lado horizontal sigue la dirección del texto (`end` = derecha en LTR). */
export type FabLogicalCorner = "bottom-end" | "bottom-start" | "top-end" | "top-start";

/**
 * Rincón del FAB para la dirección del texto: el físico (de qué lado de la pantalla queda, que decide
 * hacia dónde abre el panel), la clase lógica que lo dibuja (`be`/`bs`/`te`/`ts`, con `inset-inline-*`)
 * y el marco en el que se dibuja. Un rincón lógico usa la dirección del texto (en RTL, `end` es la
 * izquierda y todo el FAB se espeja). Uno físico se dibuja en un marco LTR (el componente le pone
 * `dir="ltr"` al contenedor en RTL), así queda igual que en LTR: mismo lado, acciones alineadas al borde.
 */
export const resolveFabCorner = (
  corner: FabPhysicalCorner | FabLogicalCorner,
  dir: "ltr" | "rtl"
): { physical: FabPhysicalCorner; logical: "be" | "bs" | "te" | "ts"; frame: "ltr" | "rtl" } => {
  const vertical = corner.startsWith("t") ? "t" : "b";
  if (corner.length === 2) {
    const right = corner.endsWith("r");
    return {
      physical: corner as FabPhysicalCorner,
      logical: `${vertical}${right ? "e" : "s"}`,
      frame: "ltr"
    };
  }
  const end = corner.endsWith("end");
  const right = dir === "rtl" ? !end : end;
  return {
    physical: `${vertical}${right ? "r" : "l"}`,
    logical: `${vertical}${end ? "e" : "s"}`,
    frame: dir
  };
};
