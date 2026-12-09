import { defineSlots } from "../slotsLogic";

/**
 * Partes de `passwordRequirements` (ver `slotCatalog.ts`).
 *
 * `list` es el `<ul>` (la raíz es un `<div>` porque el aviso cortés no puede vivir dentro de la
 * lista); `item` es cada regla, `icon` su marca de cumplida/pendiente y `text` su texto.
 */
export const PASSWORD_REQUIREMENTS_SLOTS = defineSlots("passwordRequirements", {
  root: "kapi-pwreq",
  list: "kapi-pwreq__list",
  item: "kapi-pwreq__item",
  icon: "kapi-pwreq__icon",
  text: "kapi-pwreq__text"
} as const);
