// Pure geometry for a pie or donut chart. No DOM, no measurement, no dependencies.
//
// The canvas is an SVG `viewBox="0 0 100 100"` with the circle centered at (50, 50) and radius
// 50. Unlike the line chart, the pie keeps its aspect ratio (a stretched pie is an ellipse, and an
// ellipse lies about the share of each slice), so arcs are plain SVG arcs in that box.
//
// Angles are FRACTIONS OF A TURN (0..1), starting at twelve o'clock and going clockwise, which is
// how a pie is read. The fractions come from the raw values; the percentages written next to them
// are rounded separately (see `piePercentages`), so the drawing never inherits a rounding error.

import { SERIES_SLOTS } from "../../hooks/themeDeriveLogic";

/** One slice of the pie as the consumer gives it. */
export type KapiPieDatum = {
  /** Stable id; React key and table row id. */
  id: string;
  /** Name in the legend and in the table. */
  label: string;
  /** Size of the slice. Negative, `NaN` or infinite reads as zero. */
  value: number;
};

/** A slice ready to draw: its sanitized value and the palette slot it takes (0-based). */
export type KapiPieSlot = KapiPieDatum & {
  /** Palette slot, 0-based. `SERIES_SLOTS` (8) is the neutral «Otros» slice. */
  slot: number;
};

/** Where a slice starts and ends, in fractions of a turn from twelve o'clock, clockwise. */
export type KapiPieAngle = {
  /** Start of the slice, 0..1. */
  start: number;
  /** End of the slice, 0..1. Equal to `start` for an empty slice. */
  end: number;
};

/** Id of the slice that collects everything past the eighth one. */
export const PIE_OTHER_ID = "__other";

/** Radius of the hole of a donut, in the 0..100 canvas (the outer radius is 50). */
export const PIE_DONUT_INNER = 30;

/** A slice cannot be negative: negatives and non-finite values read as zero. */
export const pieValue = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

/**
 * The palette color of a series, by 0-based index: `var(--kapi-series-(N+1))`.
 *
 * The palette has eight slots in FIXED order and no ninth one (see the comment above
 * `--kapi-series-1` in `@kapiuara/tokens`): what does not fit goes to «Otros». So anything outside
 * 0..7 (including a negative or a fraction) is the neutral «Otros» color, `--kapi-muted`, never a
 * color made up on the spot or a cycle back to slot 1, which would make two slices look the same.
 */
export const seriesColor = (index: number): string =>
  Number.isInteger(index) && index >= 0 && index < SERIES_SLOTS
    ? `var(--kapi-series-${index + 1})`
    : "var(--kapi-muted)";

/**
 * The slices to draw, each with its palette slot. Up to eight keep their own color, in order; from
 * the ninth on they are summed into one «Otros» slice (`PIE_OTHER_ID`, slot 8, neutral color),
 * which is what the token palette prescribes. Grouping goes by INPUT order: pass the slices sorted
 * by size if the small ones are the ones that should end up in «Otros».
 */
export const groupPieSlices = (
  data: readonly KapiPieDatum[],
  otherLabel: string,
  max: number = SERIES_SLOTS
): KapiPieSlot[] => {
  const kept = data
    .slice(0, max)
    .map((d, slot) => ({ id: d.id, label: d.label, value: pieValue(d.value), slot }));
  if (data.length <= max) return kept;
  const rest = data.slice(max).reduce((total, d) => total + pieValue(d.value), 0);
  return [...kept, { id: PIE_OTHER_ID, label: otherLabel, value: rest, slot: max }];
};

/**
 * Each value as a percentage of the total, rounded to `decimals` and adding up to exactly 100.
 *
 * Largest remainder: every share is floored, and the units still missing to reach 100 go to the
 * shares with the largest remainders. Ties go to the earlier slice, so the same data always round
 * the same way. A zero share never receives a unit. With an empty or all-zero total, everything is
 * 0 instead of a division by zero.
 */
export const piePercentages = (values: readonly number[], decimals = 1): number[] => {
  const clean = values.map(pieValue);
  const total = clean.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return clean.map(() => 0);
  const places = Math.max(0, Math.floor(decimals));
  const scale = 10 ** places;
  const target = 100 * scale;
  const raw = clean.map((v) => (v / total) * target);
  // The epsilon keeps 49.999999… (a float that IS 50) from flooring to 49.
  const floors = raw.map((r) => Math.floor(r + 1e-9));
  let missing = target - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, rem: r - (floors[i] as number) }))
    .filter((x) => x.rem > 1e-9)
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (missing <= 0) break;
    floors[i] = (floors[i] as number) + 1;
    missing -= 1;
  }
  return floors.map((f) => Number((f / scale).toFixed(places)));
};

/** Start and end of each slice, from the raw values. An all-zero total gives empty slices. */
export const pieAngles = (values: readonly number[]): KapiPieAngle[] => {
  const clean = values.map(pieValue);
  const total = clean.reduce((a, b) => a + b, 0);
  let acc = 0;
  return clean.map((v) => {
    const start = total > 0 ? acc / total : 0;
    acc += v;
    const end = total > 0 ? acc / total : 0;
    return { start, end };
  });
};

const CENTER = 50;
const OUTER = 50;

/** Rounded to three decimals, without `-0`, so the path text is stable across engines. */
const num = (n: number): string => {
  const r = Math.round(n * 1000) / 1000;
  return String(r === 0 ? 0 : r);
};

/** The point at `turn` (fraction) on a circle of radius `r`, clockwise from twelve o'clock. */
const at = (turn: number, r: number): string => {
  const a = turn * 2 * Math.PI;
  return `${num(CENTER + r * Math.sin(a))} ${num(CENTER - r * Math.cos(a))}`;
};

const circle = (r: number, sweep: 0 | 1): string =>
  `M${CENTER} ${num(CENTER - r)} A${r} ${r} 0 1 ${sweep} ${CENTER} ${num(CENTER + r)} ` +
  `A${r} ${r} 0 1 ${sweep} ${CENTER} ${num(CENTER - r)} Z`;

/**
 * The SVG path of one slice, between two fractions of a turn, in the 0..100 canvas. With `inner`
 * above zero it is a ring segment (donut). A full turn is drawn as a circle, because an SVG arc
 * whose start and end coincide draws nothing; a full donut is two circles and needs
 * `fill-rule="evenodd"` to keep its hole. An empty slice gives `""`.
 */
export const pieArcPath = (start: number, end: number, inner = 0): string => {
  const span = end - start;
  if (!(span > 1e-9)) return "";
  const r = OUTER;
  const ri = Math.max(0, Math.min(inner, OUTER));
  if (span >= 1 - 1e-9) return ri > 0 ? `${circle(r, 1)} ${circle(ri, 0)}` : circle(r, 1);
  const large = span > 0.5 ? 1 : 0;
  if (ri === 0) return `M${CENTER} ${CENTER} L${at(start, r)} A${r} ${r} 0 ${large} 1 ${at(end, r)} Z`;
  return (
    `M${at(start, r)} A${r} ${r} 0 ${large} 1 ${at(end, r)} ` +
    `L${at(end, ri)} A${ri} ${ri} 0 ${large} 0 ${at(start, ri)} Z`
  );
};

const shareFormatters = new Map<string, Intl.NumberFormat>();

/**
 * A share as a percentage in the given locale: `33.3` → "33,3 %" in Spanish, "33.3%" in English,
 * with exactly `decimals` fraction digits so the column of a table lines up. Takes the number
 * already in percent (as `piePercentages` returns it), not a 0..1 ratio.
 */
export const formatPieShare = (percent: number, locale = "es", decimals = 1): string => {
  const places = Math.max(0, Math.floor(decimals));
  const key = `${locale}|${places}`;
  let f = shareFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits: places,
      maximumFractionDigits: places
    });
    shareFormatters.set(key, f);
  }
  return Number.isFinite(percent) ? f.format(percent / 100) : "";
};
