/** Alto y ancho en píxeles de un elemento. */
export type KapiElementSize = {
  /** Ancho del borde exterior, en píxeles (sin la escala de una animación en curso). */
  width: number;
  /** Alto del borde exterior, en píxeles. */
  height: number;
};

/** Tamaño de arranque: antes de la primera medición no se sabe nada, y cero es más honesto que un invento. */
export const EMPTY_ELEMENT_SIZE: KapiElementSize = { width: 0, height: 0 };

/**
 * ¿Son el mismo tamaño? Es la guarda que evita un render por cada notificación del observador:
 * un `ResizeObserver` avisa también cuando el elemento se movió sin cambiar de tamaño, y sin esta
 * comparación cada aviso crearía un objeto nuevo y volvería a renderizar al consumidor.
 */
export const sameSize = (a: KapiElementSize, b: KapiElementSize): boolean =>
  a.width === b.width && a.height === b.height;
