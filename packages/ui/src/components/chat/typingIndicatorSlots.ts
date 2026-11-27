import { defineSlots } from "../slotsLogic";

/** Partes de `typingIndicator` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const TYPING_INDICATOR_SLOTS = defineSlots("typingIndicator", {
  root: "kapi-typing",
  dots: "kapi-typing__dots",
  dot: "kapi-typing__dot",
  text: "kapi-typing__text"
} as const);
