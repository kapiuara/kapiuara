import { defineSlots } from "../slotsLogic";

/**
 * Partes de `lineChart` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las nueve primeras (`head` … `legenditem`) las dibuja `KapiChartFrame`, la cáscara que comparten
 * los gráficos, pero se declaran POR GRÁFICO y no una vez: su clase lleva el prefijo del bloque
 * (`kapi-linechart__head`), así que el valor de cada parte —que tiene que ser la clase que ya tiene— es
 * distinto en cada uno, y el `data-slot` también (`lineChart-head`).
 */
export const LINE_CHART_SLOTS = defineSlots("lineChart", {
  root: "kapi-linechart",
  head: "kapi-linechart__head",
  title: "kapi-linechart__title",
  empty: "kapi-linechart__empty",
  tablewrap: "kapi-linechart__tablewrap",
  table: "kapi-linechart__table",
  serie: "kapi-linechart__serie",
  swatch: "kapi-linechart__swatch",
  legend: "kapi-linechart__legend",
  legenditem: "kapi-linechart__legenditem",
  plot: "kapi-linechart__plot",
  axis: "kapi-linechart__axis",
  tick: "kapi-linechart__tick",
  ticklabel: "kapi-linechart__ticklabel",
  canvas: "kapi-linechart__canvas",
  svg: "kapi-linechart__svg",
  area: "kapi-linechart__area",
  line: "kapi-linechart__line",
  dot: "kapi-linechart__dot",
  endlabel: "kapi-linechart__endlabel",
  cats: "kapi-linechart__cats",
  cat: "kapi-linechart__cat"
} as const);
