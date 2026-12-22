/**
 * Pure logic of `KapiScale` (NPS, Likert, semantic differential). Not `scaleLogic.ts`, which is the
 * shared size scale.
 */

/** One point of a survey scale: its value and, optionally, the text shown with it. */
export type SurveyScalePoint<V extends string | number = number, L = unknown> = {
  value: V;
  label?: L | undefined;
};

/**
 * Every integer from `min` to `max`, both included (0–10 gives the 11 points of an NPS). Decimal
 * bounds round inwards; an inverted or non-finite range gives no points instead of looping.
 */
export const rangePoints = (min: number, max: number): SurveyScalePoint<number, never>[] => {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  const points: SurveyScalePoint<number, never>[] = [];
  for (let value = Math.ceil(min); value <= Math.floor(max); value += 1) points.push({ value });
  return points;
};

/** The explicit `points` when given; otherwise the `min`..`max` range. */
export const resolveScalePoints = <V extends string | number, L>(
  points: readonly SurveyScalePoint<V, L>[] | undefined,
  min: number,
  max: number
): readonly SurveyScalePoint<V | number, L>[] => points ?? rangePoints(min, max);

/**
 * Whether some point carries its own label (Likert). Then every point shows its text and the scale
 * may become a vertical list when narrow; otherwise the points are compact squares with the value.
 */
export const hasPointLabels = (points: readonly SurveyScalePoint<string | number, unknown>[]): boolean =>
  points.some((p) => p.label !== undefined && p.label !== null && p.label !== false && p.label !== "");
