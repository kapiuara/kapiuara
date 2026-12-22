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

/**
 * Which of `count` faces (saddest first) draws value `index + 1` of a `max`-step scale: the faces
 * are spread over the scale so the worst value gets the saddest face and the best the happiest.
 */
export const faceIndex = (index: number, max: number, count: number): number =>
  max <= 1 ? Math.floor(count / 2) : Math.round((index * (count - 1)) / (max - 1));

/** Faces are a single choice, not an amount: only the face of `value` is lit. */
export const faceFills = (value: number, max: number): StarFill[] => {
  const v = normalizeRating(value, max);
  return Array.from({ length: max }, (_, i) => (v === i + 1 ? "full" : "empty"));
};

/** Label of a whole `value` (1-based) in `labels`, or undefined for 0, halves or a missing label. */
export const ratingValueLabel = (labels: readonly string[] | undefined, value: number): string | undefined =>
  labels && Number.isInteger(value) && value >= 1 ? labels[value - 1] : undefined;
