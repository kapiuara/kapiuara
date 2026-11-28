import { defineSlots } from "../slotsLogic";

/**
 * Partes de `segmented` (ver `slotCatalog.ts`).
 *
 * `indicator` es la pastilla que se desliza bajo el ítem elegido; la ubica JS por ref, así que su
 * posición no se retoca desde CSS, pero su color, su radio y su sombra sí.
 */
export const SEGMENTED_SLOTS = defineSlots("segmented", {
  root: "kapi-seg",
  indicator: "kapi-seg__indicator",
  button: "kapi-seg__btn",
  icon: "kapi-seg__ico",
  count: "kapi-seg__n"
} as const);
