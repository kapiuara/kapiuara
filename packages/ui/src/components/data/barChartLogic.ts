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
 */
export const barScale = (values: readonly number[], tickCount = 4): KapiBarScale => {
  const count = Math.max(1, Math.floor(finite(tickCount)));
  const peak = values.reduce((top, value) => Math.max(top, finite(value)), 0);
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
  for (let i = 0; i * step <= max + step / 1e6; i += 1) ticks.push(Number((i * step).toPrecision(12)));
  return { max, ticks };
};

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
