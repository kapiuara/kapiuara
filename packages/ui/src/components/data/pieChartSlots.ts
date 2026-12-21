import { defineSlots } from "../slotsLogic";

/**
 * Partes de `pieChart` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las nueve primeras (`head` … `legenditem`) las dibuja `KapiChartFrame`, la cáscara que comparten
 * los gráficos; se declaran acá con el prefijo del bloque, igual que en `barChartSlots.ts`.
 */
export const PIE_CHART_SLOTS = defineSlots("pieChart", {
  root: "kapi-piechart",
  head: "kapi-piechart__head",
  title: "kapi-piechart__title",
  empty: "kapi-piechart__empty",
  tablewrap: "kapi-piechart__tablewrap",
  table: "kapi-piechart__table",
  serie: "kapi-piechart__serie",
  swatch: "kapi-piechart__swatch",
  legend: "kapi-piechart__legend",
  legenditem: "kapi-piechart__legenditem",
  plot: "kapi-piechart__plot",
  svg: "kapi-piechart__svg",
  slice: "kapi-piechart__slice",
  center: "kapi-piechart__center",
  total: "kapi-piechart__total",
  totallabel: "kapi-piechart__totallabel"
} as const);
