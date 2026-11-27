import { defineSlots } from "../slotsLogic";

/** Partes de `sparkline` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SPARKLINE_SLOTS = defineSlots("sparkline", {
  root: "kapi-sparkline",
  svg: "kapi-sparkline__svg",
  area: "kapi-sparkline__area",
  line: "kapi-sparkline__line",
  last: "kapi-sparkline__last"
} as const);
