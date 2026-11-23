/** Estado del visor: cuánto se acercó y cuánto se corrió el contenido, en píxeles de pantalla. */
export type KapiViewportState = {
  /** Factor de escala. 1 es el tamaño natural del contenido. */
  scale: number;
  /** Desplazamiento horizontal del contenido respecto del centro del marco. */
  x: number;
  /** Desplazamiento vertical. */
  y: number;
};

/** Un tamaño en píxeles. */
export type KapiViewportSize = { width: number; height: number };

/** Hasta dónde se puede acercar y alejar. */
export type KapiViewportLimits = {
  /** Escala mínima. */
  min: number;
  /** Escala máxima. */
  max: number;
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const finite = (v: number, fallback: number): number => (Number.isFinite(v) ? v : fallback);

/** El estado de arranque: tamaño natural, centrado. */
export const VIEWPORT_IDENTITY: KapiViewportState = { scale: 1, x: 0, y: 0 };

/**
 * Escala a la que el contenido entra entero en el marco, sin deformarse (la menor de las dos
 * razones). Un contenido o un marco de lado cero devuelve 1: no hay nada que ajustar y dividir
 * daría infinito.
 */
export const fitScale = (content: KapiViewportSize, frame: KapiViewportSize): number => {
  const cw = finite(content.width, 0);
  const ch = finite(content.height, 0);
  const fw = finite(frame.width, 0);
  const fh = finite(frame.height, 0);
  if (cw <= 0 || ch <= 0 || fw <= 0 || fh <= 0) return 1;
  return Math.min(fw / cw, fh / ch);
};

/**
 * Cuánto puede correrse el contenido en cada eje sin dejar un borde adentro del marco.
 *
 * Cuando el contenido escalado es MÁS CHICO que el marco el margen es cero, o sea que queda
 * centrado y no se puede arrastrar: dejarlo moverse haría que una foto chica se vaya de la
 * pantalla y haya que buscarla.
 */
export const panBounds = (
  content: KapiViewportSize,
  frame: KapiViewportSize,
  scale: number
): KapiViewportSize => {
  const s = finite(scale, 1);
  const w = finite(content.width, 0) * s;
  const h = finite(content.height, 0) * s;
  return {
    width: Math.max(0, (w - finite(frame.width, 0)) / 2),
    height: Math.max(0, (h - finite(frame.height, 0)) / 2)
  };
};

/** Acota un estado: la escala a sus límites y el desplazamiento a lo que el contenido permite. */
export const clampViewport = (
  state: KapiViewportState,
  content: KapiViewportSize,
  frame: KapiViewportSize,
  limits: KapiViewportLimits
): KapiViewportState => {
  const min = finite(limits.min, 1);
  const max = Math.max(min, finite(limits.max, min));
  const scale = clamp(finite(state.scale, 1), min, max);
  const bounds = panBounds(content, frame, scale);
  return {
    scale,
    x: clamp(finite(state.x, 0), -bounds.width, bounds.width),
    y: clamp(finite(state.y, 0), -bounds.height, bounds.height)
  };
};

/**
 * Cambia la escala dejando quieto el punto que está bajo el cursor.
 *
 * Es lo que hace que acercar con la rueda se sienta bien: sin esto el contenido se agranda desde el
 * centro y lo que la persona estaba mirando se le escapa de la pantalla. `point` va en coordenadas
 * **relativas al centro del marco**, que es el mismo origen del desplazamiento.
 */
export const zoomAt = (
  state: KapiViewportState,
  nextScale: number,
  point: { x: number; y: number },
  content: KapiViewportSize,
  frame: KapiViewportSize,
  limits: KapiViewportLimits
): KapiViewportState => {
  const min = finite(limits.min, 1);
  const max = Math.max(min, finite(limits.max, min));
  const from = finite(state.scale, 1);
  const to = clamp(finite(nextScale, from), min, max);
  if (to === from) return clampViewport(state, content, frame, limits);
  // El punto del contenido bajo el cursor tiene que seguir cayendo en el mismo lugar del marco:
  // x' = p - (p - x) * to/from.
  const k = to / from;
  const px = finite(point.x, 0);
  const py = finite(point.y, 0);
  return clampViewport(
    { scale: to, x: px - (px - finite(state.x, 0)) * k, y: py - (py - finite(state.y, 0)) * k },
    content,
    frame,
    limits
  );
};

/** Estado que ajusta el contenido al marco y lo centra. */
export const fitViewport = (
  content: KapiViewportSize,
  frame: KapiViewportSize,
  limits: KapiViewportLimits
): KapiViewportState =>
  clampViewport({ scale: fitScale(content, frame), x: 0, y: 0 }, content, frame, limits);

/**
 * ¿El doble clic acerca o vuelve a ajustar? Acerca mientras esté cerca del ajuste; una vez
 * acercado, el segundo doble clic devuelve al ajuste. Un solo gesto para ir y volver.
 */
export const doubleTapScale = (current: number, fitted: number, limits: KapiViewportLimits): number => {
  const min = finite(limits.min, 1);
  const max = Math.max(min, finite(limits.max, min));
  const cerca = Math.abs(finite(current, 1) - finite(fitted, 1)) < 0.01;
  return cerca ? clamp(Math.max(fitted * 2, 1), min, max) : clamp(fitted, min, max);
};

/**
 * Distancia entre dos dedos, para el pellizco. Devuelve 0 con menos de dos puntos, que es lo que
 * deja al llamador distinguir "no hay gesto" sin mirar la longitud.
 */
export const pinchDistance = (points: readonly { x: number; y: number }[]): number => {
  if (points.length < 2) return 0;
  const [a, b] = points as [{ x: number; y: number }, { x: number; y: number }];
  return Math.hypot(finite(b.x, 0) - finite(a.x, 0), finite(b.y, 0) - finite(a.y, 0));
};

/** Punto medio entre dos dedos: el foco del pellizco. Con menos de dos puntos, el origen. */
export const pinchCenter = (points: readonly { x: number; y: number }[]): { x: number; y: number } => {
  if (points.length < 2) return { x: 0, y: 0 };
  const [a, b] = points as [{ x: number; y: number }, { x: number; y: number }];
  return { x: (finite(a.x, 0) + finite(b.x, 0)) / 2, y: (finite(a.y, 0) + finite(b.y, 0)) / 2 };
};
