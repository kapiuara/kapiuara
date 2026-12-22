import { defineSlots } from "../slotsLogic";

/** Partes de `saveStatus` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SAVE_STATUS_SLOTS = defineSlots("saveStatus", {
  root: "kapi-save-status",
  icon: "kapi-save-status__icon",
  text: "kapi-save-status__text",
  time: "kapi-save-status__time",
  retry: "kapi-save-status__retry"
} as const);
