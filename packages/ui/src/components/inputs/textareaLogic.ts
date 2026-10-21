export type AutosizeBounds = {
  /** Minimum height in px (usually `rows` worth of text). */
  minHeight: number;
  /** Optional maximum height in px; beyond it the textarea scrolls. */
  maxHeight?: number | undefined;
};

/**
 * Height a textarea should take for its content. Pure: callers pass the measured
 * `scrollHeight` (content + padding) and get back the clamped height plus whether
 * the content overflows the maximum (so the caller can enable scrolling).
 */
export const autosizeHeight = (
  scrollHeight: number,
  { minHeight, maxHeight }: AutosizeBounds
): { height: number; overflowing: boolean } => {
  const floor = Math.max(scrollHeight, minHeight);
  if (maxHeight !== undefined && floor > maxHeight) {
    return { height: Math.max(maxHeight, minHeight), overflowing: true };
  }
  return { height: floor, overflowing: false };
};

/** Min/max heights in px from row counts, given line height and vertical padding + borders. */
export const rowsToHeight = (rows: number, lineHeight: number, chrome: number): number =>
  Math.round(rows * lineHeight + chrome);
