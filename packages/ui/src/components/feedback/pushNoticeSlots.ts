import { defineSlots } from "../slotsLogic";

/**
 * Partes de `pushNotice` (ver `slotCatalog.ts`). La caja, el ícono, el título y la acción son las de
 * `KapiAlert`, con sus propias partes; `help` son los pasos para desbloquear y `error` el motivo del fallo.
 */
export const PUSH_NOTICE_SLOTS = defineSlots("pushNotice", {
  root: "kapi-pushnotice",
  description: "kapi-pushnotice__desc",
  help: "kapi-pushnotice__help",
  error: "kapi-pushnotice__error"
} as const);
