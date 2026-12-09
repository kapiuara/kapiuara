/**
 * El flotante que reabre el panel plegado en celular se esconde mientras se baja leyendo y vuelve
 * al subir, como las barras de una app nativa: así no tapa el texto que pasa por debajo. Arriba
 * del todo y al final se ve siempre (al final el contenido ya le reservó su lugar con
 * `--kapi-reopen-space`).
 */

/** Píxeles de scroll en una dirección antes de cambiar: absorbe el temblor del dedo y el rebote. */
export const REOPEN_SCROLL_THRESHOLD = 8;

/** Margen para dar por llegado el final: el `scrollTop` llega con decimales y redondeado. */
const END_SLACK = 2;

export type ReopenScrollState = {
  /** Posición del contenedor que scrollea. */
  top: number;
  /** Cuánto se movió desde la lectura anterior (positivo = hacia abajo). */
  delta: number;
  /** Llegó al final del recorrido. */
  atEnd: boolean;
};

/** Si el flotante queda escondido después de este scroll. */
export const nextReopenHidden = (
  hidden: boolean,
  { top, delta, atEnd }: ReopenScrollState,
  threshold: number = REOPEN_SCROLL_THRESHOLD
): boolean => {
  if (top <= 0 || atEnd) return false;
  if (delta > threshold) return true;
  if (delta < -threshold) return false;
  return hidden;
};

/** Lo que se lee de un elemento que puede scrollear. */
export type ScrollBox = { scrollTop: number; scrollHeight: number; clientHeight: number };

/**
 * Posición del contenedor que de verdad scrollea entre los candidatos (el documento o el contenido
 * de la cáscara, según la app): el de mayor recorrido. Sin recorrido no hay final.
 */
export const scrollPosition = (boxes: readonly ScrollBox[]): { top: number; atEnd: boolean } => {
  let best: ScrollBox | undefined;
  let bestRange = 0;
  for (const box of boxes) {
    const range = box.scrollHeight - box.clientHeight;
    if (range > bestRange) {
      best = box;
      bestRange = range;
    }
  }
  if (best === undefined) return { top: 0, atEnd: false };
  return { top: best.scrollTop, atEnd: best.scrollTop >= bestRange - END_SLACK };
};
