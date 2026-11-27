import { defineSlots } from "../slotsLogic";

/** Partes de `unsavedBar` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const UNSAVED_BAR_SLOTS = defineSlots("unsavedBar", {
  root: "kapi-unsaved-bar",
  label: "kapi-unsaved-bar__label",
  dot: "kapi-unsaved-bar__dot",
  actions: "kapi-unsaved-bar__actions"
} as const);
