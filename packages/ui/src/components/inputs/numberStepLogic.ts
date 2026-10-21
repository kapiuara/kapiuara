export type StepBounds = { min?: number | undefined; max?: number | undefined; step?: number | undefined };

const decimals = (n: number): number => {
  const s = String(n);
  const exp = /e-(\d+)$/i.exec(s);
  if (exp) {
    const mantissa = s.slice(0, exp.index);
    const dotM = mantissa.indexOf(".");
    return (dotM === -1 ? 0 : mantissa.length - dotM - 1) + Number(exp[1]);
  }
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
};

/** Clamp to optional bounds. */
export const clampNumber = (value: number, { min, max }: StepBounds = {}): number => {
  let v = value;
  if (min !== undefined && v < min) v = min;
  if (max !== undefined && v > max) v = max;
  return v;
};

/**
 * Move `value` by `delta` steps (-1 / +1, or any multiple) and clamp to bounds.
 * Rounds to the step's precision so 0.1 + 0.2 style noise never reaches the UI.
 */
export const stepValue = (value: number, delta: number, { min, max, step = 1 }: StepBounds = {}): number => {
  const base = Number.isFinite(value) ? value : (min ?? 0);
  const next = base + delta * step;
  const precision = Math.max(decimals(step), decimals(base));
  return clampNumber(Number(next.toFixed(precision)), { min, max });
};

export const canDecrement = (value: number, { min }: StepBounds = {}): boolean =>
  min === undefined || value > min;

export const canIncrement = (value: number, { max }: StepBounds = {}): boolean =>
  max === undefined || value < max;
