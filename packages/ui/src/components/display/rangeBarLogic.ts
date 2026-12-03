// Geometry of `KapiRangeBar`: where each segment and each axis tick sits, in percent of the track.
// Pure, so the component only orchestrates the DOM.

/** How a segment is drawn: `soft` (a tinted band, the planned range), `solid` (a full bar on top,
 *  what happened) or `open` (a striped bar, a range that started and has no end yet). */
export type KapiRangeVariant = "soft" | "solid" | "open";

/** Box of a segment on the track, in percent: where it starts and how wide it is. */
export type RangeBox = { start: number; width: number };

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Position of `value` on a `min`–`max` track, in percent, clamped to the track. */
export const rangePercent = (value: number, min: number, max: number): number => {
  if (!(max > min) || !Number.isFinite(value)) return 0;
  return clamp(((value - min) / (max - min)) * 100, 0, 100);
};

/**
 * Box of a segment on the track. A segment without `to` runs to the end of the track (an `open`
 * range that has not closed). A segment fully outside the track gives `null`. A `solid` or `open`
 * segment never shrinks below `minWidth` percent, so a very short one is still seen; it grows
 * towards the end and backs off at the right edge so it never leaves the track.
 */
export const segmentBox = (
  segment: { from: number; to?: number | undefined; variant?: KapiRangeVariant | undefined },
  min: number,
  max: number,
  minWidth = 0.8
): RangeBox | null => {
  if (!(max > min)) return null;
  const to = segment.to ?? max;
  const low = Math.min(segment.from, to);
  const high = Math.max(segment.from, to);
  if (high < min || low > max) return null;
  const start = rangePercent(low, min, max);
  let width = rangePercent(high, min, max) - start;
  if ((segment.variant ?? "solid") !== "soft") width = Math.max(width, minWidth);
  return { start: Math.min(start, 100 - width), width };
};

/** The ticks that fall on the track, each with its position in percent. */
export const axisTicks = (
  ticks: readonly number[],
  min: number,
  max: number
): { value: number; at: number }[] =>
  max > min
    ? ticks.filter((t) => t >= min && t <= max).map((value) => ({ value, at: rangePercent(value, min, max) }))
    : [];

/** Spoken summary of a bar: each labelled segment as «label from–to», joined by «; ». */
export const rangeSummary = (
  segments: readonly { from: number; to?: number | undefined; label?: string | undefined }[],
  format: (value: number) => string
): string =>
  segments
    .filter((s) => s.label)
    .map((s) => `${s.label} ${format(s.from)}–${s.to === undefined ? "…" : format(s.to)}`)
    .join("; ");
