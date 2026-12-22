import { defineSlots } from "../slotsLogic";

/**
 * Partes de `filterBar` (ver `slotCatalog.ts`).
 *
 * `main` es la fila siempre visible; `pinned` los filtros obligatorios, que no se esconden ni en el
 * celular; `primary` los filtros a la vista (cada uno en un `item`, que se mide para saber si entra);
 * `more` la zona que abre el botón `toggle` (con su `count`
 * de filtros activos). `tools` es el lugar donde una `KapiTable` justo debajo acopla sus
 * herramientas; en el teléfono `lead` es la acción que queda a la vista y `overflow` el botón ⋯ que
 * abre `overflowMenu` con las demás. Con `layout="grid"`, `grid` es la grilla de los filtros (con
 * `pinned`, `primary` y `more` sin caja propia adentro) y `gridEnd` la celda final con el botón de
 * filtros y el de limpiar. `group` es la caja de un `KapiFilterBarGroup`: filtros que no se separan.
 */
export const FILTER_BAR_SLOTS = defineSlots("filterBar", {
  root: "kapi-filterbar",
  main: "kapi-filterbar__main",
  search: "kapi-filterbar__search",
  pinned: "kapi-filterbar__pinned",
  primary: "kapi-filterbar__primary",
  item: "kapi-filterbar__item",
  group: "kapi-filterbar__group",
  toggle: "kapi-filterbar__toggle",
  label: "kapi-filterbar__label",
  labelShort: "kapi-filterbar__label-short",
  count: "kapi-filterbar__count",
  clear: "kapi-filterbar__clear",
  actions: "kapi-filterbar__actions",
  tools: "kapi-filterbar__tools",
  lead: "kapi-filterbar__lead",
  overflow: "kapi-filterbar__overflow",
  overflowMenu: "kapi-filterbar__overflow-menu",
  more: "kapi-filterbar__more",
  grid: "kapi-filterbar__grid",
  gridEnd: "kapi-filterbar__gridend"
} as const);
