import { defineSlots } from "../slotsLogic";

/** Partes de `cardList` (ver `slotCatalog.ts` para el contrato). */
export const CARD_LIST_SLOTS = defineSlots("cardList", {
  root: "kapi-cardlist",
  item: "kapi-cardlist__item",
  more: "kapi-cardlist__more",
  count: "kapi-cardlist__count"
} as const);
