import { defineSlots } from "../slotsLogic";

/**
 * Partes de `filterBar` (ver `slotCatalog.ts`).
 *
 * `main` es la fila siempre visible; `primary` los filtros a la vista; `more` la zona que abre el
 * botón `toggle` (con su `count` de filtros activos).
 */
export const FILTER_BAR_SLOTS = defineSlots("filterBar", {
  root: "kapi-filterbar",
  main: "kapi-filterbar__main",
  search: "kapi-filterbar__search",
  primary: "kapi-filterbar__primary",
  toggle: "kapi-filterbar__toggle",
  label: "kapi-filterbar__label",
  labelShort: "kapi-filterbar__label-short",
  count: "kapi-filterbar__count",
  clear: "kapi-filterbar__clear",
  actions: "kapi-filterbar__actions",
  more: "kapi-filterbar__more"
} as const);
