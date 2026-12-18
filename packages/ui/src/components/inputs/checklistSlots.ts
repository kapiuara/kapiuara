import { defineSlots } from "../slotsLogic";

/**
 * Partes de `checklist` (ver `slotCatalog.ts`).
 *
 * `option` es la fila clickeable y `box` la casilla dibujada a mano que lleva el tilde; `text`
 * agrupa `name` y `description`, que son las dos líneas de la opción. `more` es el botón de `collapse`.
 */
export const CHECKLIST_SLOTS = defineSlots("checklist", {
  root: "kapi-checklist",
  label: "kapi-checklist__label",
  bulk: "kapi-checklist__bulk",
  list: "kapi-checklist__list",
  option: "kapi-checklist__option",
  box: "kapi-checklist__box",
  text: "kapi-checklist__text",
  name: "kapi-checklist__name",
  description: "kapi-checklist__desc",
  empty: "kapi-checklist__empty",
  more: "kapi-checklist__more"
} as const);
