import { defineSlots } from "../slotsLogic";

/** Partes de `countdown` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const COUNTDOWN_SLOTS = defineSlots("countdown", {
  root: "kapi-countdown",
  prefix: "kapi-countdown__prefix",
  time: "kapi-countdown__time"
} as const);
