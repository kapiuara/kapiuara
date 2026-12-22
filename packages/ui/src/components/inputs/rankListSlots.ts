import { defineSlots } from "../slotsLogic";

/**
 * Partes de `rankList` (ver `slotCatalog.ts`).
 *
 * `root` es el `<fieldset>`; `lists` envuelve las listas y `list` es cada una (la ordenada y, con
 * `max`, la de lo que quedó sin ordenar). `item` es cada fila, con su `handle` (el asa), su `position` (el
 * número), `text` (rótulo y detalle: `label`, `description`) y `actions` (los botones de subir y bajar). `divider`
 * separa lo que cuenta de lo que no, y `confirm` envuelve el botón de confirmar el orden inicial.
 */
export const RANK_LIST_SLOTS = defineSlots("rankList", {
  root: "kapi-ranklist",
  lists: "kapi-ranklist__lists",
  list: "kapi-ranklist__list",
  item: "kapi-ranklist__item",
  handle: "kapi-ranklist__handle",
  position: "kapi-ranklist__position",
  text: "kapi-ranklist__text",
  label: "kapi-ranklist__label",
  description: "kapi-ranklist__description",
  actions: "kapi-ranklist__actions",
  divider: "kapi-ranklist__divider",
  confirm: "kapi-ranklist__confirm"
} as const);
