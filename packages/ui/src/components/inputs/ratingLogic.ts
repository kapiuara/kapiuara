export type StarFill = "full" | "half" | "empty";

/** Snap a rating to 1 (or 0.5 with `allowHalf`) and clamp to 0..max. */
export const normalizeRating = (value: number, max: number, allowHalf = false): number => {
  if (!Number.isFinite(value)) return 0;
  const unit = allowHalf ? 0.5 : 1;
  const snapped = Math.round(value / unit) * unit;
  return Math.min(max, Math.max(0, snapped));
};

/** Fill state of each of the `max` stars for a given value. */
export const starFills = (value: number, max: number, allowHalf = false): StarFill[] => {
  const v = normalizeRating(value, max, allowHalf);
  return Array.from({ length: max }, (_, i) => {
    if (v >= i + 1) return "full";
    if (allowHalf && v >= i + 0.5) return "half";
    return "empty";
  });
};

/** Rating for a pointer at `ratio` (0..1) across star `index`; left half = half star when allowed. */
export const ratingFromPointer = (index: number, ratio: number, allowHalf = false): number =>
  allowHalf && ratio < 0.5 ? index + 0.5 : index + 1;

/** Keyboard handling: returns the next value, or null when the key is not handled. */
export const ratingFromKey = (key: string, value: number, max: number, allowHalf = false): number | null => {
  const unit = allowHalf ? 0.5 : 1;
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return normalizeRating(value + unit, max, allowHalf);
    case "ArrowLeft":
    case "ArrowDown":
      return normalizeRating(value - unit, max, allowHalf);
    case "Home":
      return 0;
    case "End":
      return max;
    default:
      return null;
  }
};
