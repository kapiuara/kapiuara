import { clampToStep, percentOf, type SliderRange } from "./sliderLogic";

/** Un rango de números: desde y hasta. */
export type KapiNumberRange = readonly [from: number, to: number];
/** Cuál de los dos pulgares: el de inicio o el de fin. */
export type RangeThumb = 0 | 1;

/** El rango ordenado, dentro de los límites y en los pasos. */
export const normalizeRange = ([a, b]: KapiNumberRange, range: SliderRange): KapiNumberRange => {
  const from = clampToStep(a, range);
  const to = clampToStep(b, range);
  return from <= to ? [from, to] : [to, from];
};

export const sameRange = (a: KapiNumberRange, b: KapiNumberRange): boolean => a[0] === b[0] && a[1] === b[1];

/** Mueve un pulgar sin que pase al otro: al llegar, queda en el mismo valor. */
export const moveThumb = (current: KapiNumberRange, thumb: RangeThumb, value: number): KapiNumberRange =>
  thumb === 0 ? [Math.min(value, current[1]), current[1]] : [current[0], Math.max(value, current[0])];

/**
 * El pulgar que toma un toque en `value`: el más cercano. Con los dos juntos, el que puede ir hacia ese
 * lado; si el toque cae justo encima, `null`: lo decide el primer movimiento.
 */
export const nearestThumb = ([from, to]: KapiNumberRange, value: number): RangeThumb | null => {
  if (from === to) return value < from ? 0 : value > to ? 1 : null;
  return Math.abs(value - from) <= Math.abs(value - to) ? 0 : 1;
};

/** Medio ancho del pulgar: su centro recorre la pista menos esto de cada lado. */
const THUMB_HALF = 9;

/** El valor bajo el puntero, a `offset` px del inicio de una pista de `width` px. */
export const valueAtOffset = (offset: number, width: number, range: SliderRange): number => {
  const travel = width - THUMB_HALF * 2;
  if (travel <= 0) return range.min;
  const ratio = Math.min(1, Math.max(0, (offset - THUMB_HALF) / travel));
  return clampToStep(range.min + ratio * (range.max - range.min), range);
};

/** Fracción (0 a 1) de la pista donde está `value`: la usa el CSS para pintar el tramo elegido. */
export const fractionOf = (value: number, { min, max }: SliderRange): number =>
  percentOf(value, min, max) / 100;
