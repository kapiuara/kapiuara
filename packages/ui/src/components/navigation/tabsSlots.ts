import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tabs` (ver `slotCatalog.ts`).
 *
 * `indicator` es la barra que se desliza bajo la pestaña activa; la ubica JS por ref, así que su
 * posición no se retoca desde CSS, pero su color y su grosor sí.
 */
export const TABS_SLOTS = defineSlots("tabs", {
  root: "kapi-tabs",
  indicator: "kapi-tabs__indicator",
  count: "kapi-tabs__count"
} as const);
