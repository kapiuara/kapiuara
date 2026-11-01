// Pure geometry for a line/area chart, in percentage coordinates. No DOM, no measurement.
//
// Why an SVG here and CSS rectangles for the bars: a line is a path between points, and there is
// no CSS primitive for that. The trick that keeps it responsive without measuring is a
// `viewBox="0 0 100 100"` with `preserveAspectRatio="none"`, so the path stretches to whatever box
// it gets. That distorts anything with a fixed shape, which is why only the PATHS live in the SVG:
// the stroke keeps its width with `vector-effect="non-scaling-stroke"`, and the dots and every
// label are HTML positioned in percentages, so a circle stays a circle and the text never skews.
//
// `y` is measured from the BOTTOM, like the bars, because that is how a reader reads a value off
// an axis. The flip to SVG's top-down axis happens once, in `svgY`.
import { barHeight } from "./barChartLogic";

/** A point of the line, in percentages: `x` from the left, `y` from the BOTTOM. */
export type KapiLinePoint = {
  /** 0 at the first category, 100 at the last. */
  x: number;
  /** 0 at the baseline, 100 at the top of the axis. */
  y: number;
  /** The value this point stands for, already defaulted to 0 where the series was short. */
  value: number;
};

/**
 * Where each value sits. A single point goes to the middle: a line of one point is a dot, and
 * pinning it to the left edge would read as "it starts here and stops", which is not what one
 * value means.
 */
export const linePoints = (
  values: readonly number[],
  max: number,
  count = values.length
): KapiLinePoint[] => {
  const total = Math.max(0, Math.floor(count));
  if (total === 0) return [];
  // Con un punto solo el paso no se usa (la x es fija en 50), así que no hay rama que elegir.
  const step = total === 1 ? 0 : 100 / (total - 1);
  return Array.from({ length: total }, (_, i) => {
    // `?? 0` sólo atrapa null/undefined: un NaN pasaba y llegaba al tooltip y al extremo.
    const raw = values[i];
    const value = Number.isFinite(raw) ? (raw as number) : 0;
    return { x: total === 1 ? 50 : i * step, y: barHeight(value, max), value };
  });
};

/** SVG's y axis grows downward; the points are measured from the bottom. One flip, here. */
export const svgY = (y: number): number => 100 - y;

/** The `d` of the line through the points. Empty string with nothing to draw. */
export const linePath = (points: readonly KapiLinePoint[]): string =>
  points.length === 0 ? "" : points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${svgY(p.y)}`).join(" ");

/**
 * The `d` of the area under the line, closed against the baseline. Needs two points: an area of
 * one point is a vertical line with no surface, which says nothing.
 */
export const areaPath = (points: readonly KapiLinePoint[]): string => {
  if (points.length < 2) return "";
  const first = points[0] as KapiLinePoint;
  const last = points[points.length - 1] as KapiLinePoint;
  return `${linePath(points)} L${last.x} ${svgY(0)} L${first.x} ${svgY(0)} Z`;
};

/**
 * Which point of a series carries its name, for direct labelling: the last one. The method says
 * to label the endpoint — on a line it is where the eye lands and where the series is identified
 * without matching colors against a legend.
 */
export const lineEndpoint = (points: readonly KapiLinePoint[]): KapiLinePoint | null =>
  points.length === 0 ? null : (points[points.length - 1] as KapiLinePoint);
