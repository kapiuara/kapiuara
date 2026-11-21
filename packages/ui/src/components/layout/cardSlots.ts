import { defineSlots } from "../slotsLogic";

/** Partes de `card` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const CARD_SLOTS = defineSlots("card", {
  root: "kapi-card",
  header: "kapi-panelcard__head",
  title: null,
  actions: "kapi-panelcard__actions",
  body: "kapi-card__body",
  footer: "kapi-card__foot"
} as const);
