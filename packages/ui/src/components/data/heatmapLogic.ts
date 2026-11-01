// Lógica del heatmap: de un valor a un paso de la rampa secuencial.
//
// La rampa tiene pasos discretos a propósito. Un degradé continuo se ve más "fino" pero no se
// puede leer: nadie distingue el 62% del 67% de un gradiente, y la leyenda tendría que ser una
// barra continua que tampoco se lee. Con pasos, la leyenda son N cuadritos con su rango y el ojo
// compara celdas contra la leyenda en vez de adivinar.

/** Cuántos pasos tiene la rampa secuencial (`--kapi-seq-1..5`). */
export const SEQ_STEPS = 5;

/**
 * En qué paso de la rampa cae un valor, 1-based. El rango va de 0 a `max` y se parte en tramos
 * iguales; un valor en el borde cae en el tramo de ARRIBA, así el máximo no se queda solo en un
 * paso propio.
 *
 * Un valor no finito, o un `max` que no es positivo, devuelve 0: "sin dato", que el componente
 * dibuja distinto de un cero real. Un cero real sí es el paso 1.
 */
export const heatStep = (value: number, max: number, steps = SEQ_STEPS): number => {
  const n = Math.max(1, Math.floor(steps));
  if (!Number.isFinite(value) || !(max > 0)) return 0;
  if (value <= 0) return 1;
  const ratio = Math.min(1, value / max);
  return Math.min(n, Math.ceil(ratio * n));
};

/** El valor máximo de una grilla, ignorando lo no finito. Cero o vacía devuelve 0. */
export const heatMax = (rows: readonly (readonly number[])[]): number =>
  rows.reduce((top, row) => row.reduce((t, v) => (Number.isFinite(v) && v > t ? v : t), top), 0);

/** Los cortes de cada paso, para la leyenda: `[desde, hasta]` por paso, de menor a mayor. */
export const heatLegendRanges = (max: number, steps = SEQ_STEPS): Array<[number, number]> => {
  const n = Math.max(1, Math.floor(steps));
  if (!(max > 0)) return [];
  const size = max / n;
  return Array.from({ length: n }, (_, i) => [i * size, (i + 1) * size] as [number, number]);
};
