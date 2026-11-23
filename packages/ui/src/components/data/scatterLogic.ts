/** Un punto de dispersión: dos valores numéricos y una etiqueta opcional. */
export type KapiScatterPoint = {
  /** Valor sobre el eje horizontal. */
  x: number;
  /** Valor sobre el eje vertical. */
  y: number;
  /**
   * Nombre del punto: es la cabecera de su fila en la tabla y abre su descripción accesible. Sin
   * él, la fila se llama con el nombre de la serie y la posición del punto (`Ventas 3`).
   */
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

  // En un bucle, no con `Math.min(...limpios)`: el spread pasa el array entero como ARGUMENTOS de
  // la llamada, y una nube grande (del orden de 1e5 puntos) tira `RangeError: Maximum call stack
  // size exceeded`. Medido con 200.000 valores.
  let lo = limpios[0] as number;
  let hi = lo;
  for (const v of limpios) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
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
  /*
   * Las marcas se derivan de su ÍNDICE (`min + k * paso`) y la cantidad se calcula antes de entrar
   * al bucle. Acumular con `v += paso` colgaba la pestaña: con valores grandes y juntos el paso
   * puede caer por debajo de la resolución del flotante y `v` deja de avanzar —el ULP de 1e16 es
   * 2,22, así que `1e16 + 0.5 === 1e16` es true—, con lo que el `for` no terminaba nunca y la lista
   * crecía hasta quedarse sin memoria. De paso, derivar del índice no arrastra el error acumulado.
   *
   * El `Set` es para ese mismo caso extremo: si el paso no mueve el valor, varias marcas caen en el
   * mismo número y dibujarlas repetidas las apila en el mismo lugar.
   */
  const tramos = Math.max(1, Math.round((max - min) / paso));
  const ticks = [
    ...new Set(Array.from({ length: tramos + 1 }, (_, k) => Number((min + k * paso).toPrecision(12))))
  ];
  return { min: Number(min.toPrecision(12)), max: Number(max.toPrecision(12)), ticks };
};

/**
 * Posición de un punto en porcentaje de la ventana (0 a 100 en los dos ejes). `cy` se mide **desde
 * arriba**, que es la convención de la que vienen los nombres `cx`/`cy`; el gráfico no usa SVG,
 * posiciona HTML desde abajo y da vuelta el valor al aplicarlo (`y: 100 - cy`).
 *
 * Un eje de ancho cero devuelve el centro en vez de dividir por cero.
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
 * ¿El punto cae dentro de la ventana? Sirve para no dibujar un punto pisado contra el borde, donde
 * mentiría sobre su valor.
 *
 * Qué filtra HOY en `KapiScatterChart`, que es lo único que lo usa: sólo los puntos **no finitos**
 * (`NaN`, infinitos), porque toda comparación con ellos es falsa. Un punto finito no puede quedar
 * afuera, porque los dos ejes salen de `scatterAxis` sobre esos mismos puntos y esa función
 * redondea la ventana hacia afuera. El componente no acepta ejes fijos del consumidor; la función
 * es pública y sí sirve para eso, pero esa combinación todavía no existe acá. Ojo con el filtro:
 * un punto no finito desaparece del dibujo y la tabla lo sigue listando.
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
