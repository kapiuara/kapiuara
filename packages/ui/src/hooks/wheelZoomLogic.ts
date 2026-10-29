export type WheelZoomRange = { min: number; max: number; step: number };

// Tolerancia para decir que un valor ya está sobre la grilla: `0.1 * 3` no es `0.3` en coma flotante y,
// sin ella, un valor correcto se tomaría por intermedio y el paso se comería a medias.
const EPSILON = 1e-9;

/**
 * Nivel siguiente para un `deltaY` de rueda: un paso por evento, acotado y pegado a la grilla del paso.
 *
 * Se usa el SIGNO de `deltaY`, no su magnitud. Con el trackpad llegan muchos eventos seguidos y el zoom
 * avanza rápido; la alternativa (acumular delta hasta un umbral) vuelve impredecible cuánto zoom hace un
 * gesto, y los pasos tienen que ser los mismos que los de los botones +/− del visor. `deltaY < 0`
 * (rueda hacia arriba, pellizco de apertura) acerca; `deltaY === 0` no hace nada.
 *
 * La grilla está anclada en `min`: con `min: 50` y `step: 25`, desde 110 acercar da 125 y alejar da 100.
 * Un `value` fuera de rango se acota primero (NaN cae en `min`). Con un `step` no positivo o un rango
 * inválido devuelve `value` tal cual: no hay grilla sobre la cual moverse.
 */
export const nextWheelZoom = (value: number, deltaY: number, range: WheelZoomRange): number => {
  const { min, max, step } = range;
  const valid =
    Number.isFinite(min) && Number.isFinite(max) && Number.isFinite(step) && step > 0 && min <= max;
  if (!valid || !(deltaY !== 0) || Number.isNaN(deltaY)) return value;

  const current = Number.isNaN(value) ? min : Math.min(max, Math.max(min, value));
  const position = (current - min) / step;
  const slot = deltaY < 0 ? Math.floor(position + EPSILON) + 1 : Math.ceil(position - EPSILON) - 1;
  return Math.min(max, Math.max(min, min + slot * step));
};
