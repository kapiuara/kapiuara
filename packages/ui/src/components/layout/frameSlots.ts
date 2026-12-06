import { defineSlots } from "../slotsLogic";

/** Partes de `frame` (ver `slotCatalog.ts` para el contrato). Vive junto al componente. */
export const FRAME_SLOTS = defineSlots("frame", {
  root: "kapi-frame",
  header: "kapi-frame__header",
  body: "kapi-frame__body",
  content: "kapi-frame__content",
  column: "kapi-frame__column",
  footer: "kapi-frame__footer"
} as const);
