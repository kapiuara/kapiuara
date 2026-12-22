import { defineSlots } from "../slotsLogic";

/**
 * Partes de `repeater` (ver `slotCatalog.ts` para el contrato). `body` es el elemento interno que
 * lleva el layout: la raíz es el contenedor de la consulta de ancho y no puede consultarse a sí misma.
 */
export const REPEATER_SLOTS = defineSlots("repeater", {
  root: "kapi-repeater",
  body: "kapi-repeater__body",
  header: "kapi-repeater__header",
  headerCell: "kapi-repeater__header-cell",
  rows: "kapi-repeater__rows",
  row: "kapi-repeater__row",
  fields: "kapi-repeater__fields",
  cell: "kapi-repeater__cell",
  remove: "kapi-repeater__remove",
  footer: "kapi-repeater__footer",
  total: "kapi-repeater__total",
  totalLabel: "kapi-repeater__total-label",
  totalValue: "kapi-repeater__total-value",
  actions: "kapi-repeater__actions",
  add: "kapi-repeater__add"
} as const);
