// The colors of an ordinal scale («Muy en desacuerdo» … «Muy de acuerdo»): one hue that gets further
// from the chart surface with every step, so the order is read without the legend.
//
// It is not the sequential ramp of the heatmap (`--kapi-seq-1..5`): that one has five fixed steps, and
// in the dark theme its range is too short to cut it in eight. This one is mixed from three tokens
// that already change with the theme (accent, surface and ink), so one formula serves both themes and
// follows the accent of each system. The numbers are measured in `barOrdinalLogic.test.ts`.

/** How much of accent, surface and ink a color has. They add up to 1. */
type Weights = readonly [primary: number, surface: number, ink: number];

/** The first step: half accent, half surface. It is the faintest one that still reads 2:1 on it. */
const START: Weights = [0.5, 0.5, 0];

const lerp = (a: Weights, b: Weights, t: number): Weights => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];

const percent = (share: number): string => `${Number((share * 100).toFixed(2))}%`;

/**
 * The color of step `index` (0-based) of a scale of `count` steps, as a mix of tokens.
 *
 * The last step has more ink the more steps there are: eight need the whole range to stay apart, and
 * with two or three the end would be almost black for no reason. The middle leans to the accent,
 * because a straight line from one end to the other goes through a grey.
 */
export const ordinalSeriesColor = (index: number, count: number): string => {
  const t = count > 1 ? Math.min(1, Math.max(0, index / (count - 1))) : 0.5;
  const ink = Math.min(1, 0.5 + (0.5 * Math.max(0, count - 2)) / 6);
  const end: Weights = [1 - ink, 0, ink];
  const middle = lerp(lerp(START, end, 0.5), [1, 0, 0], 0.5);
  const [primary, surface, rest] = t <= 0.5 ? lerp(START, middle, t * 2) : lerp(middle, end, t * 2 - 1);
  const base = `color-mix(in oklab, var(--kapi-chart-surface) ${percent(surface / (surface + rest))}, var(--kapi-ink))`;
  return `color-mix(in oklab, var(--kapi-primary) ${percent(primary)}, ${base})`;
};
