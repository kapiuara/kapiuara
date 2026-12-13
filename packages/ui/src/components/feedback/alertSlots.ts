import { defineSlots } from "../slotsLogic";

/** Partes de `alert` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const ALERT_SLOTS = defineSlots("alert", {
  root: "kapi-alert",
  icon: "kapi-alert__ico",
  body: "kapi-alert__body",
  title: "kapi-alert__title",
  message: "kapi-alert__msg",
  action: "kapi-alert__action",
  close: "kapi-alert__close"
} as const);
