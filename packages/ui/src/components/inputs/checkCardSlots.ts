import { defineSlots } from "../slotsLogic";

/**
 * Partes de `checkCard` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase raíz la arma `checkCardClasses` según el tipo (`checkbox`/`radio`) y el
 * estado marcado. `className` sigue llegando a la etiqueta contenedora.
 */
export const CHECK_CARD_SLOTS = defineSlots("checkCard", {
  icon: "kapi-checkcard__icon",
  title: "kapi-checkcard__t",
  description: "kapi-checkcard__s"
} as const);
