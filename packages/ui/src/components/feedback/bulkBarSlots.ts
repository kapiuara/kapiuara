import { defineSlots } from "../slotsLogic";

/** Partes de `bulkBar` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const BULK_BAR_SLOTS = defineSlots("bulkBar", {
  root: "kapi-bulk-bar",
  label: "kapi-bulk-bar__label",
  actions: "kapi-bulk-bar__actions"
} as const);
