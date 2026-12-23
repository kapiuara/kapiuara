// Pure geometry for a bar chart, as percentages. No DOM, no measurement, no dependencies.
//
// Percentages and not SVG, on purpose: a bar chart is rectangles against a baseline, which CSS
// already does, and a percentage-based plot is responsive without measuring the container. An SVG
// with a fixed `viewBox` either distorts its text (`preserveAspectRatio="none"`) or needs a
// resize observer to stay crisp. A line chart will need real paths; this is not that.
//
// Zero is the baseline, always. A bar whose length does not start at zero lies about the ratio
// between bars, which is the only thing a bar chart is for.

/** The top of the axis and the ticks under it, both in data units. */
export type KapiBarScale = {
  /** The value the top of the plot stands for; always a round number, never the raw maximum. */
  max: number;
  /** Tick values from zero up to `max`, inclusive. */
  ticks: readonly number[];
};

/** Steps a nice axis is allowed to land on, per power of ten. */
const STEPS = [1, 2, 2.5, 5, 10] as const;

const finite = (value: number): number => (Number.isFinite(value) ? value : 0);

/**
 * A rounded axis that covers `values`, with at most `tickCount` steps above zero.
 *
 * Negatives do not get their own direction: this chart anchors at zero, so a negative value is
 * floored there and the bar reads as empty. A dataset that needs both directions needs a
 * different form, not a taller axis.
 *
 * With `end` (see `barAxisEnd`) the axis stops exactly there, whatever the values are. The steps are
 * still round and the end is always written; the step before it goes when it is less than half a
 * step away, or their two labels would touch.
 */
export const barScale = (values: readonly number[], tickCount = 4, end?: number): KapiBarScale => {
  const count = Math.max(1, Math.floor(finite(tickCount)));
  const peak = end ?? values.reduce((top, value) => Math.max(top, finite(value)), 0);
  // An all-zero or empty dataset still draws an axis: 0 to 1, so the grid has somewhere to be.
  if (peak <= 0) return { max: 1, ticks: [0, 1] };

  const rough = peak / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  // `rough / power` cae en [1, 10) y STEPS termina en 10, así que el `find` acierta siempre con
  // aritmética exacta. El `?? 10` es la red por si `Math.log10` redondea una década para abajo;
  // no es un camino normal y por eso no tiene test propio.
  const step = (STEPS.find((candidate) => candidate * power >= rough) ?? 10) * power;
  const max = Math.ceil(peak / step) * step;
  // Con un `peak` en los extremos del rango de los doubles, `power` puede caer a 0 (y dejar el
  // paso en 0) o `max` puede desbordar a Infinity. Las dos cosas vuelven infinito el `for` de
  // abajo y cuelgan la pestaña, así que acá se vuelve al mismo eje que un dataset vacío.
  if (!(step > 0) || !Number.isFinite(step) || !Number.isFinite(max)) return { max: 1, ticks: [0, 1] };
  const ticks: number[] = [];
  // Accumulate by index, not by `+= step`: adding 0.1 ten times does not land on 1.
  const last = end === undefined ? max : end - step / 2;
  for (let i = 0; i * step <= last + step / 1e6; i += 1) ticks.push(Number((i * step).toPrecision(12)));
  return end === undefined ? { max, ticks } : { max: end, ticks: [...ticks, end] };
};

/** The end of the axis the app asked for, or `undefined` if it is not one (zero, negative, `NaN`…). */
export const barAxisEnd = (max: number | undefined): number | undefined =>
  max !== undefined && Number.isFinite(max) && max > 0 ? max : undefined;

/** How tall a bar is, as a percentage of the plot (0-100). Clamped: no bar escapes its box. */
export const barHeight = (value: number, max: number): number => {
  if (!(max > 0)) return 0;
  return Math.min(100, Math.max(0, (finite(value) / max) * 100));
};

/**
 * A number for an axis label. Thousands become `1,2 k` and millions `3,4 M`, because an axis with
 * `1200000` on it pushes the plot sideways for no information. The decimal comma is the one the
 * UI of this design system writes in.
 */
export const barTickLabel = (value: number): string => {
  // Igual que `formatDataValue`: un no finito se dibuja como nada, nunca como "NaN" o "Infinity M".
  if (!Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  const short = (divisor: number, suffix: string): string => {
    const scaled = value / divisor;
    const text = Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1).replace(".", ",");
    return `${text} ${suffix}`;
  };
  if (abs >= 1_000_000) return short(1_000_000, "M");
  if (abs >= 1000) return short(1000, "k");
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
};

/** Cuándo se escribe el valor sobre la barra. */
export type KapiBarValueLabels = "auto" | "all" | "max" | "none";

/**
 * Cuántas barras como mucho llevan su valor escrito en `auto`. El método de dataviz es explícito:
 * una etiqueta al lado de cada marca es ruido y no se lee, y las etiquetas directas funcionan
 * **porque** son escasas. Seis es el techo donde todavía se leen de un vistazo; pasando eso el
 * valor queda en el eje, el tooltip y la tabla, que es donde se busca un número exacto.
 */
export const DIRECT_LABEL_MAX_BARS = 6;

/**
 * Qué barras llevan su valor escrito, como un predicado por índice plano (serie × categoría).
 * `auto` las escribe todas mientras entren pocas, y arriba de ahí sólo la más alta, que es la que
 * cuenta la historia. Devuelve una función y no un array para no armar una lista por render.
 */
export const barValueLabelPredicate = (
  values: readonly number[],
  mode: KapiBarValueLabels = "auto"
): ((index: number) => boolean) => {
  if (mode === "none") return () => false;
  if (mode === "all") return () => true;
  const few = mode === "auto" && values.length <= DIRECT_LABEL_MAX_BARS;
  if (few) return () => true;
  // El máximo: si empatan, gana el primero, así la elección no depende del orden de recorrido.
  let best = -1;
  let top = -Infinity;
  values.forEach((value, i) => {
    const v = Number.isFinite(value) ? value : -Infinity;
    if (v > top) {
      top = v;
      best = i;
    }
  });
  return (index) => index === best && top > -Infinity;
};

/**
 * El total de cada categoría, para el eje de un gráfico apilado. Apilado el eje NO llega al mayor
 * valor suelto sino a la suma más alta: si llegara al valor suelto, la pila más alta se saldría
 * del plot.
 *
 * `rows` es serie por serie, cada una con un valor por categoría.
 */
export const barStackTotals = (rows: readonly (readonly number[])[], categories: number): number[] =>
  Array.from({ length: Math.max(0, Math.floor(categories)) }, (_, i) =>
    rows.reduce((sum, row) => {
      const v = row[i];
      return sum + (Number.isFinite(v) && (v as number) > 0 ? (v as number) : 0);
    }, 0)
  );

/**
 * The segments of ONE stacked category on an axis with a fixed end, as percentages of the plot. The
 * one that crosses the end is cut there and the ones past it are left out, and so are the empty ones:
 * the bar has a minimum of 2px, which at the end of a full stack would be drawn outside the plot.
 */
export const barStackSegments = (
  values: readonly number[],
  max: number
): { series: number; size: number }[] => {
  let total = 0;
  return values
    .map((value, series) => {
      const start = barHeight(total, max);
      total += magnitude(value);
      return { series, size: Number((barHeight(total, max) - start).toPrecision(12)) };
    })
    .filter(({ size }) => size > 0);
};

/**
 * The total of each SERIES over its categories, for a share of the whole series: a survey question
 * drawn as one series with a bar per option reads «128 · 42 %», and that 42 % is of this total.
 * Same rule as `barStackTotals`: an empty, negative or non finite value adds nothing.
 */
export const barSeriesTotals = (rows: readonly (readonly number[])[]): number[] =>
  rows.map((row) => row.reduce((sum, v) => sum + (Number.isFinite(v) && v > 0 ? v : 0), 0));

/** Cómo se ordenan las categorías antes de dibujarlas. */
export type KapiBarSort = "none" | "desc" | "asc";

/**
 * El orden en que van las categorías, como una lista de índices.
 *
 * Ordenar de mayor a menor es lo que hace legible una comparación de partes: con las barras
 * apoyadas en la misma base y ordenadas, el ojo lee el ranking sin contar. El criterio es el
 * TOTAL de la categoría sumando las series, que es lo que se compara cuando hay más de una.
 *
 * `none` deja el orden que vino, que es lo correcto cuando el eje significa algo —meses, pasos de
 * un proceso—: ahí reordenar destruye la información.
 */
export const barCategoryOrder = (
  rows: readonly (readonly number[])[],
  categories: number,
  sort: KapiBarSort = "none"
): number[] => {
  const total = Math.max(0, Math.floor(categories));
  const indices = Array.from({ length: total }, (_, i) => i);
  if (sort === "none") return indices;
  const sumas = barStackTotals(rows, total);
  // Orden estable: con dos totales iguales gana el que ya venía primero.
  return indices.sort((a, b) => {
    const diff = (sumas[b] as number) - (sumas[a] as number);
    if (diff !== 0) return sort === "desc" ? diff : -diff;
    return a - b;
  });
};

// ---- Diverging stacked bars (Likert results) ----
//
// The plain chart anchors at zero on the start edge. A diverging chart anchors at a CENTER line
// instead: some series grow from it towards the start, the others towards the end, and a neutral
// one sits astride. The direction comes from the SERIES, never from the sign of a value: a count
// of «Muy en desacuerdo» is a positive number that belongs on the start side.

/** How a diverging chart is asked for: `true` splits the series by position, the object names the neutral ones. */
export type KapiBarDiverging = boolean | { neutral?: readonly string[] | undefined };

/** Which series (by index) go to each side of the center, each list in series order. */
export type KapiBarDivergingSplit = {
  /** Series that grow from the center towards the start. The last one touches the center. */
  negative: readonly number[];
  /** Series astride the center: half of their sum on each side. */
  neutral: readonly number[];
  /** Series that grow from the center towards the end. The first one touches the center. */
  positive: readonly number[];
};

/**
 * Decides the side of each series from its position in the scale.
 *
 * Without named neutrals the series are read as an ordered scale: the first half is negative, the
 * second half positive, and with an odd count the middle one is neutral, which is what a Likert
 * scale is. With `neutral` ids, those series are neutral wherever they are («No sabe» at the end)
 * and the REST is split in halves; an odd rest gives its extra series to the positive side.
 */
export const barDivergingSplit = (
  ids: readonly string[],
  diverging: Exclude<KapiBarDiverging, false>
): KapiBarDivergingSplit => {
  const indexes = ids.map((_, i) => i);
  const named = typeof diverging === "object" ? diverging.neutral : undefined;
  if (named === undefined) {
    const half = Math.floor(ids.length / 2);
    return {
      negative: indexes.slice(0, half),
      neutral: ids.length % 2 === 1 ? [half] : [],
      positive: indexes.slice(ids.length - half)
    };
  }
  const neutralIds = new Set(named);
  const rest = indexes.filter((i) => !neutralIds.has(ids[i] as string));
  const half = Math.floor(rest.length / 2);
  return {
    negative: rest.slice(0, half),
    neutral: indexes.filter((i) => neutralIds.has(ids[i] as string)),
    positive: rest.slice(half)
  };
};

/** One segment of a diverging row, in data units measured from the center. */
export type KapiBarDivergingSegment = {
  /** Index of the series it draws. */
  series: number;
  /** Where its start edge is: negative on the start side of the center, positive on the end side. */
  start: number;
  /** Its length. Zero for an empty, negative or non finite value. */
  size: number;
};

const magnitude = (value: number | undefined): number =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;

const sumOf = (values: readonly number[], indexes: readonly number[]): number =>
  indexes.reduce((sum, i) => sum + magnitude(values[i]), 0);

/**
 * The segments of ONE category, in drawing order from the start edge to the end edge: negatives,
 * neutrals, positives. `values` has one value per series. Segments are contiguous: each one starts
 * where the previous one ends, and the neutral block is centered on zero.
 */
export const barDivergingSegments = (
  values: readonly number[],
  split: KapiBarDivergingSplit
): KapiBarDivergingSegment[] => {
  const order = [...split.negative, ...split.neutral, ...split.positive];
  let cursor = -(sumOf(values, split.negative) + sumOf(values, split.neutral) / 2);
  return order.map((series) => {
    const size = magnitude(values[series]);
    // `|| 0`: a row without negatives starts at `-0`, which reads as `0` everywhere but `Object.is`.
    const segment = { series, start: cursor || 0, size };
    cursor += size;
    return segment;
  });
};

/**
 * How far the widest row reaches on each side of the center, over ALL categories. Each side takes
 * its own maximum, so the two can come from different rows: that is what lets every row share one
 * center line and one scale. `rows` is series by series, like `barStackTotals`.
 */
export const barDivergingExtent = (
  rows: readonly (readonly number[])[],
  categories: number,
  split: KapiBarDivergingSplit
): { negative: number; positive: number } => {
  let negative = 0;
  let positive = 0;
  for (let i = 0; i < Math.max(0, Math.floor(categories)); i += 1) {
    const values = rows.map((row) => row[i] as number);
    const half = sumOf(values, split.neutral) / 2;
    negative = Math.max(negative, sumOf(values, split.negative) + half);
    positive = Math.max(positive, sumOf(values, split.positive) + half);
  }
  return { negative, positive };
};

/** The axis of a diverging chart: one step for both sides, so a length means the same on each. */
export type KapiBarDivergingScale = {
  /** What the start edge of the plot stands for, as a magnitude (no sign). */
  negativeMax: number;
  /** What the end edge of the plot stands for. */
  positiveMax: number;
  /** Tick values from `-negativeMax` to `positiveMax`, zero included. The sign is the side, not the label. */
  ticks: readonly number[];
  /** Where the center line is, as a percentage of the plot from its start edge (0-100). */
  center: number;
};

/**
 * A rounded axis around the center. The step is the one `barScale` picks for the LARGER side with
 * `tickCount` steps, and each side is rounded up to it on its own: the sides are not forced to be
 * symmetric, because a mostly positive result would waste half the plot.
 *
 * With `end` both sides stop exactly there: the app fixed the axis to compare charts, and with one
 * side of its own the center would move between them.
 */
export const barDivergingScale = (
  extent: { negative: number; positive: number },
  tickCount = 4,
  end?: number
): KapiBarDivergingScale => {
  if (end !== undefined) {
    const side = barScale([], tickCount, end).ticks;
    const before = side
      .slice(1)
      .reverse()
      .map((tick) => -tick);
    return { negativeMax: end, positiveMax: end, ticks: [...before, ...side], center: 50 };
  }
  const negative = magnitude(extent.negative);
  const positive = magnitude(extent.positive);
  const base = barScale([Math.max(negative, positive)], tickCount);
  const step = base.ticks[1] as number;
  const round = (value: number): number => Number((Math.ceil(value / step - 1e-9) * step).toPrecision(12));
  const negativeMax = round(negative);
  // Without data the end side keeps one step, so the grid has somewhere to be.
  const positiveMax = negative === 0 && positive === 0 ? step : round(positive);
  const before = Math.round(negativeMax / step);
  const after = Math.round(positiveMax / step);
  const ticks: number[] = [];
  for (let i = -before; i <= after; i += 1) ticks.push(Number((i * step).toPrecision(12)) || 0);
  return { negativeMax, positiveMax, ticks, center: (negativeMax / (negativeMax + positiveMax)) * 100 };
};

const percent = (value: number): number => Math.min(100, Math.max(0, value));

/** Where a point at `offset` from the center falls, as a percentage of the plot from its start edge. */
export const barDivergingPosition = (offset: number, scale: KapiBarDivergingScale): number =>
  percent(((scale.negativeMax + finite(offset)) / (scale.negativeMax + scale.positiveMax)) * 100);

/** How long a segment of `size` is, as a percentage of the plot. It does not know where it starts. */
export const barDivergingSize = (size: number, scale: KapiBarDivergingScale): number =>
  percent((finite(size) / (scale.negativeMax + scale.positiveMax)) * 100);

/** How long a segment is INSIDE the plot: on an axis with a fixed end, what goes past it is cut. */
export const barDivergingVisible = (segment: KapiBarDivergingSegment, scale: KapiBarDivergingScale): number =>
  Number(
    (
      barDivergingPosition(segment.start + segment.size, scale) - barDivergingPosition(segment.start, scale)
    ).toPrecision(12)
  );
