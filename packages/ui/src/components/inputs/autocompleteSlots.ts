import { defineSlots } from "../slotsLogic";

/**
 * Partes de `autocomplete` (ver `slotCatalog.ts`).
 *
 * El menú se portalea a la raíz `.kapi` más cercana y lo posiciona `usePlacement`, así que su
 * posición no se retoca desde CSS; su fondo, su borde y su sombra sí.
 */
export const AUTOCOMPLETE_SLOTS = defineSlots("autocomplete", {
  root: "kapi-ac",
  spinner: "kapi-ac__spinner",
  menu: "kapi-ac__menu",
  list: "kapi-ac__list",
  option: "kapi-ac__opt",
  mark: "kapi-ac__mark",
  status: "kapi-ac__status"
} as const);
