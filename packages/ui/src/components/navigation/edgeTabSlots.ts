import { defineSlots } from "../slotsLogic";

/**
 * Partes de `edgetab` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS y sus clases se lean en el mismo lugar.
 */
export const EDGE_TAB_SLOTS = defineSlots("edgetab", {
  root: "kapi-edgetab",
  icon: "kapi-edgetab__ico",
  label: "kapi-edgetab__label"
} as const);
