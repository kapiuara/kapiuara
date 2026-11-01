// Lógica del sparkline: el resumen que se lee en voz alta y el techo de su eje.
//
// Un sparkline no lleva eje ni leyenda, así que lo único que lo hace accesible es su nombre. Que
// el consumidor TENGA que escribirlo sería el camino seguro para que quede sin nombre, así que se
// deriva del dato y se puede pisar.
import { barScale } from "./barChartLogic";

/** Hacia dónde fue la serie, comparando el primer valor finito con el último. */
export type KapiSparklineTrend = "up" | "down" | "flat";

const finite = (values: readonly number[]): number[] => values.filter((v) => Number.isFinite(v));

/** La tendencia de una serie. Sin datos, o con uno solo, no hay tendencia que contar. */
export const sparklineTrend = (values: readonly number[]): KapiSparklineTrend => {
  const xs = finite(values);
  if (xs.length < 2) return "flat";
  const first = xs[0] as number;
  const last = xs[xs.length - 1] as number;
  if (last > first) return "up";
  if (last < first) return "down";
  return "flat";
};

/**
 * El techo del eje de un sparkline. A diferencia de un gráfico con eje visible, acá no hay ticks
 * que redondear, así que el techo es el máximo: estirar hasta un número redondo sólo achataría la
 * forma, que es lo único que un sparkline tiene para decir.
 */
export const sparklineMax = (values: readonly number[]): number => {
  const peak = finite(values).reduce((top, v) => Math.max(top, v), 0);
  return peak > 0 ? peak : barScale([]).max;
};

/** Textos del nombre accesible, para poder traducirlos. */
export type KapiSparklineLabelParts = {
  /** Cómo empieza la frase. */
  trend: string;
  /** Qué palabra usa cada dirección. */
  up: string;
  down: string;
  flat: string;
  /** Conector del rango: "de 3 a 9". */
  from: string;
  to: string;
};

/**
 * El nombre accesible: "Tendencia: sube, de 820 a 1380". Es lo único que un lector de pantalla
 * tiene de un sparkline, así que se arma solo y el consumidor lo pisa con `aria-label` si su
 * contexto ya lo dice mejor.
 */
export const sparklineLabel = (
  values: readonly number[],
  parts: KapiSparklineLabelParts,
  format: (value: number) => string
): string => {
  const xs = finite(values);
  if (xs.length === 0) return parts.trend;
  const dir = sparklineTrend(values);
  const word = dir === "up" ? parts.up : dir === "down" ? parts.down : parts.flat;
  const first = format(xs[0] as number);
  const last = format(xs[xs.length - 1] as number);
  return xs.length === 1
    ? `${parts.trend}: ${first}`
    : `${parts.trend}: ${word}, ${parts.from} ${first} ${parts.to} ${last}`;
};
