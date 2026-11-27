import { defineSlots } from "../slotsLogic";

/**
 * Partes de `scatterChart` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las nueve primeras (`head` … `legenditem`) las dibuja `KapiChartFrame`, la cáscara que comparten
 * los gráficos, pero se declaran POR GRÁFICO y no una vez: su clase lleva el prefijo del bloque
 * (`kapi-scatterchart__head`), así que el valor de cada parte —que tiene que ser la clase que ya tiene— es
 * distinto en cada uno, y el `data-slot` también (`scatterChart-head`).
 */
export const SCATTER_CHART_SLOTS = defineSlots("scatterChart", {
  root: "kapi-scatterchart",
  head: "kapi-scatterchart__head",
  title: "kapi-scatterchart__title",
  empty: "kapi-scatterchart__empty",
  tablewrap: "kapi-scatterchart__tablewrap",
  table: "kapi-scatterchart__table",
  serie: "kapi-scatterchart__serie",
  swatch: "kapi-scatterchart__swatch",
  legend: "kapi-scatterchart__legend",
  legenditem: "kapi-scatterchart__legenditem",
  plot: "kapi-scatterchart__plot",
  axisy: "kapi-scatterchart__axisy",
  ticky: "kapi-scatterchart__ticky",
  tickx: "kapi-scatterchart__tickx",
  ticklabel: "kapi-scatterchart__ticklabel",
  canvas: "kapi-scatterchart__canvas",
  dot: "kapi-scatterchart__dot",
  axisx: "kapi-scatterchart__axisx"
} as const);
