import { defineSlots } from "../slotsLogic";

/** Partes de `messageBubble` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const MESSAGE_BUBBLE_SLOTS = defineSlots("messageBubble", {
  root: "kapi-bubble",
  author: "kapi-bubble__author",
  reply: "kapi-bubble__reply",
  text: "kapi-bubble__text",
  media: "kapi-bubble__media",
  meta: "kapi-bubble__meta",
  /*
   * `null` porque la parte NO tiene clase propia: `.kapi-bubble__time` no aparece en NINGÚN CSS del
   * paquete —lo encontró la regla 4 de `slotCoverage.test.ts`, que exige que cada clase del
   * catálogo exista—. La hora hereda su aspecto de `.kapi-bubble__meta`. La clase vestigial se sigue
   * emitiendo en el DOM por si una app la apunta; declarar la parte la deja direccionable por
   * `data-slot` y por `classNames`.
   */
  time: null,
  status: "kapi-bubble__status"
} as const);
