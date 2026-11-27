import { defineSlots } from "../slotsLogic";

/** Partes de `chatThread` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const CHAT_THREAD_SLOTS = defineSlots("chatThread", {
  root: "kapi-chatthread",
  scroll: "kapi-chatthread__scroll",
  content: "kapi-chatthread__content",
  pill: "kapi-chatthread__pill"
} as const);
