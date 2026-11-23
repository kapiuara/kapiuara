/** Un punto de dispersión: dos valores numéricos y una etiqueta opcional. */
export type KapiScatterPoint = {
  /** Valor sobre el eje horizontal. */
  x: number;
  /** Valor sobre el eje vertical. */
  y: number;
  /** Nombre del punto, para la tabla y el `title` del círculo. Sin él se usan los valores. */
  label?: string | undefined;
};

/** Eje de dispersión: su ventana y las marcas de adentro, en unidades de dato. */
export type KapiScatterAxis = {
  /** Valor del borde inferior. */
  min: number;
  /** Valor del borde superior. */
  max: number;
  /** Marcas, de `min` a `max` inclusive. */
  ticks: readonly number[];
};

const finite = (n: number, fallback = 0): number => (Number.isFinite(n) ? n : fallback);

/** Paso "redondo" (1, 2, 5 × 10ⁿ) que cubre `span` en a lo sumo `count` tramos. */
const nicePaso = (span: number, count: number): number => {
  const crudo = span / Math.max(1, count);
  const magnitud = 10 ** Math.floor(Math.log10(crudo));
  const norm = crudo / magnitud;
  const factor = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return factor * magnitud;
};

/**
 * Ventana redondeada que cubre `values`, con a lo sumo `tickCount` tramos.
 *
 * **No es `barScale` y no debe serlo.** El eje de un gráfico de barras tiene que arrancar en CERO,
 * porque el largo de la barra ES el valor y truncar el eje miente sobre las proporciones. El de una
 * dispersión es una ventana sobre los datos: forzarlo a cero aplastaría la nube contra una esquina
 * cuando los valores están lejos del origen (sueldos, años, temperaturas). Son dos reglas distintas
 * sobre el mismo problema, no la misma regla escrita dos veces.
 */
export const scatterAxis = (values: readonly number[], tickCount = 4): KapiScatterAxis => {
  const count = Math.max(1, Math.floor(finite(tickCount, 4)));
  const limpios = values.filter((v) => Number.isFinite(v));
  if (limpios.length === 0) return { min: 0, max: 1, ticks: [0, 1] };

  let lo = Math.min(...limpios);
  let hi = Math.max(...limpios);
  // Todos iguales: una ventana de ancho cero no se puede dibujar; se abre una unidad alrededor.
  if (lo === hi) {
    const margen = Math.abs(lo) > 0 ? Math.abs(lo) / 10 : 1;
    lo -= margen;
    hi += margen;
  }
  const paso = nicePaso(hi - lo, count);
  if (!(paso > 0) || !Number.isFinite(paso)) return { min: 0, max: 1, ticks: [0, 1] };

  const min = Math.floor(lo / paso) * paso;
  const max = Math.ceil(hi / paso) * paso;
  const ticks: number[] = [];
  for (let v = min; v <= max + paso / 1e6; v += paso) ticks.push(Number(v.toPrecision(12)));
  return { min: Number(min.toPrecision(12)), max: Number(max.toPrecision(12)), ticks };
};

/**
 * Posición de un punto dentro del `viewBox` de 100×100, con el eje Y ya dado vuelta (el 0 del SVG
 * está arriba). Un eje de ancho cero devuelve el centro en vez de dividir por cero.
 */
export const scatterPosition = (
  point: KapiScatterPoint,
  x: KapiScatterAxis,
  y: KapiScatterAxis
): { cx: number; cy: number } => {
  const anchoX = x.max - x.min;
  const anchoY = y.max - y.min;
  const cx = anchoX === 0 ? 50 : ((point.x - x.min) / anchoX) * 100;
  const cy = anchoY === 0 ? 50 : 100 - ((point.y - y.min) / anchoY) * 100;
  return { cx: Number(cx.toFixed(3)), cy: Number(cy.toFixed(3)) };
};

/**
 * ¿El punto cae dentro de la ventana? Los ejes salen de los datos, así que normalmente sí; deja de
 * ser cierto si el consumidor fija los suyos, y un punto afuera se descarta en vez de dibujarse
 * pisado contra el borde, donde mentiría sobre su valor.
 */
export const scatterInside = (point: KapiScatterPoint, x: KapiScatterAxis, y: KapiScatterAxis): boolean =>
  point.x >= x.min && point.x <= x.max && point.y >= y.min && point.y <= y.max;

/** Texto corto de una marca: entero si lo es, si no con los decimales que haga falta (hasta 2). */
export const scatterTickLabel = (value: number): string => {
  if (!Number.isFinite(value)) return "";
  if (Number.isInteger(value)) return String(value);
  const abs = Math.abs(value);
  return value.toFixed(abs < 1 ? 2 : 1);
};
