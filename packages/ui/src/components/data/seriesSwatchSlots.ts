import { defineSlots } from "../slotsLogic";

/** Partes de `seriesSwatch` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SERIES_SWATCH_SLOTS = defineSlots("seriesSwatch", {
  root: "kapi-seriesswatch",
  mark: "kapi-seriesswatch__mark",
  label: "kapi-seriesswatch__label"
} as const);
