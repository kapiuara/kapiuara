import { defineSlots } from "../slotsLogic";

/** Partes de `chatDivider` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const CHAT_DIVIDER_SLOTS = defineSlots("chatDivider", {
  root: "kapi-chatdiv",
  label: "kapi-chatdiv__label"
} as const);
