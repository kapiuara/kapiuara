import { defineSlots } from "../slotsLogic";

/** Partes de `chatList` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const CHAT_LIST_SLOTS = defineSlots("chatList", {
  root: "kapi-chatlist",
  item: "kapi-chatlist__item",
  avatar: "kapi-chatlist__avatar",
  main: "kapi-chatlist__main",
  top: "kapi-chatlist__top",
  name: "kapi-chatlist__name",
  time: "kapi-chatlist__time",
  bottom: "kapi-chatlist__bottom",
  preview: "kapi-chatlist__preview"
} as const);
