import { defineSlots } from "../slotsLogic";

/** Partes de `heatmap` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const HEATMAP_SLOTS = defineSlots("heatmap", {
  root: "kapi-heatmap",
  head: "kapi-heatmap__head",
  title: "kapi-heatmap__title",
  empty: "kapi-heatmap__empty",
  tablewrap: "kapi-heatmap__tablewrap",
  table: "kapi-heatmap__table",
  plot: "kapi-heatmap__plot",
  grid: "kapi-heatmap__grid",
  corner: "kapi-heatmap__corner",
  colhead: "kapi-heatmap__colhead",
  rowhead: "kapi-heatmap__rowhead",
  cell: "kapi-heatmap__cell",
  value: "kapi-heatmap__value",
  rowvaluehead: "kapi-heatmap__rowvaluehead",
  rowvalue: "kapi-heatmap__rowvalue",
  legend: "kapi-heatmap__legend",
  legenditem: "kapi-heatmap__legenditem",
  swatch: "kapi-heatmap__swatch"
} as const);
