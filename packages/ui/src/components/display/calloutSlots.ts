import { defineSlots } from "../slotsLogic";

/** Partes de `callout` (ver `slotCatalog.ts` para el contrato). Vive junto al componente. */
export const CALLOUT_SLOTS = defineSlots("callout", {
  root: "kapi-callout",
  icon: "kapi-callout__ico",
  body: "kapi-callout__body",
  title: "kapi-callout__title",
  content: "kapi-callout__content"
} as const);
