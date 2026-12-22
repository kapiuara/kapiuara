import { defineSlots } from "../slotsLogic";

/**
 * Partes de `barChart` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las nueve primeras (`head` … `legenditem`) las dibuja `KapiChartFrame`, la cáscara que comparten
 * los gráficos, pero se declaran POR GRÁFICO y no una vez: su clase lleva el prefijo del bloque
 * (`kapi-barchart__head`), así que el valor de cada parte —que tiene que ser la clase que ya tiene— es
 * distinto en cada uno, y el `data-slot` también (`barChart-head`).
 */
export const BAR_CHART_SLOTS = defineSlots("barChart", {
  root: "kapi-barchart",
  head: "kapi-barchart__head",
  title: "kapi-barchart__title",
  empty: "kapi-barchart__empty",
  tablewrap: "kapi-barchart__tablewrap",
  table: "kapi-barchart__table",
  serie: "kapi-barchart__serie",
  swatch: "kapi-barchart__swatch",
  legend: "kapi-barchart__legend",
  legenditem: "kapi-barchart__legenditem",
  plot: "kapi-barchart__plot",
  axis: "kapi-barchart__axis",
  tick: "kapi-barchart__tick",
  ticklabel: "kapi-barchart__ticklabel",
  center: "kapi-barchart__center",
  groups: "kapi-barchart__groups",
  group: "kapi-barchart__group",
  bars: "kapi-barchart__bars",
  bar: "kapi-barchart__bar",
  value: "kapi-barchart__value",
  cat: "kapi-barchart__cat",
  axislabel: "kapi-barchart__axislabel"
} as const);
