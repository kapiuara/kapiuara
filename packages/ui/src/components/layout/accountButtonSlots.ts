import { defineSlots } from "../slotsLogic";

/**
 * Partes de `accountButton` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` es el botón; `avatar` es el `KapiAvatar` de adentro (lleva este `data-slot`, no el suyo:
 * el avatar reenvía los `data-*` que recibe). El menú que abre es un `KapiAccountMenu` y se retoca
 * con sus propias partes (`accountMenu-*`).
 */
export const ACCOUNT_BUTTON_SLOTS = defineSlots("accountButton", {
  root: "kapi-acctbtn",
  avatar: "kapi-acctbtn__avatar",
  name: "kapi-acctbtn__name",
  chevron: "kapi-acctbtn__chevron"
} as const);
