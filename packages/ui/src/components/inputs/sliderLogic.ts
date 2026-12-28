export type SliderRange = { min: number; max: number; step: number };

/** Decimal places of a step (0.25 -> 2), used to avoid float noise like 0.30000000000000004. */
const decimals = (n: number): number => {
  const s = String(n);
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
};

/** Snap `value` to the nearest step from `min`, clamped to [min, max]. */
export const clampToStep = (value: number, { min, max, step }: SliderRange): number => {
  if (Number.isNaN(value)) return min;
  const clamped = Math.min(Math.max(value, min), max);
  if (step <= 0) return clamped;
  const snapped = min + Math.round((clamped - min) / step) * step;
  const precision = Math.max(decimals(step), decimals(min));
  const fixed = Number(snapped.toFixed(precision));
  // The last step may overshoot `max` when (max - min) is not a multiple of step.
  return Math.min(fixed, max);
};

/** Values that carry a mark: from `min`, one every `marks` (every `step` with `true`). `max` only if it falls on one. */
export const sliderMarks = (
  marks: boolean | number | undefined,
  { min, max, step }: SliderRange
): number[] => {
  const every = marks === true ? step : marks || 0;
  if (!(every > 0) || max <= min) return [];
  const precision = Math.max(decimals(every), decimals(min));
  // The tiny margin keeps the last mark when the division leaves float noise (0.3 / 0.1).
  const count = Math.floor((max - min) / every + 1e-9);
  return Array.from({ length: count + 1 }, (_, i) => Number((min + i * every).toFixed(precision)));
};

/** Position of `value` within [min, max] as a 0..100 percentage (drives the track fill). */
export const percentOf = (value: number, min: number, max: number): number => {
  if (max <= min) return 0;
  const pct = ((value - min) / (max - min)) * 100;
  return Math.min(100, Math.max(0, pct));
};

/**
 * Keyboard step from `value` (the resting position of an unanswered slider), in logical LTR keys.
 * Returns the snapped value, or null when the key is not handled.
 */
export const sliderKeyValue = (key: string, value: number, range: SliderRange): number | null => {
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return clampToStep(value + range.step, range);
    case "ArrowLeft":
    case "ArrowDown":
      return clampToStep(value - range.step, range);
    case "Home":
      return range.min;
    case "End":
      return clampToStep(range.max, range);
    default:
      return null;
  }
};
