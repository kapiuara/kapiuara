import { defineSlots } from "../slotsLogic";

/**
 * Partes de `settingsMatrix` (ver `slotCatalog.ts`).
 *
 * `head` es la fila de encabezados: `corner` dice qué abarcan las casillas de columna y cada
 * `columnHeader` lleva `columnLabel` y `columnDescription`. Cada `group` es un `<tbody>` con su
 * `groupHeader` (`groupTitle`, `groupDescription` y `groupToggle`, la casilla del grupo). En una `row`,
 * `rowHeader` lleva `rowLabel`, `rowDescription` y `lock` (la explicación de una fila bloqueada). La
 * `cell` lleva `cellLabel` (el rótulo de la columna, a la vista sólo en el ancho angosto) y, según el
 * caso, `control` (una celda propia), `saving` o `unavailable`.
 */
export const SETTINGS_MATRIX_SLOTS = defineSlots("settingsMatrix", {
  root: "kapi-setmatrix",
  table: "kapi-setmatrix__table",
  head: "kapi-setmatrix__head",
  corner: "kapi-setmatrix__corner",
  columnHeader: "kapi-setmatrix__colhead",
  columnLabel: "kapi-setmatrix__collabel",
  columnDescription: "kapi-setmatrix__coldesc",
  group: "kapi-setmatrix__group",
  groupHeader: "kapi-setmatrix__grouphead",
  groupTitle: "kapi-setmatrix__grouptitle",
  groupDescription: "kapi-setmatrix__groupdesc",
  groupToggle: "kapi-setmatrix__grouptoggle",
  row: "kapi-setmatrix__row",
  rowHeader: "kapi-setmatrix__rowhead",
  rowLabel: "kapi-setmatrix__rowlabel",
  rowDescription: "kapi-setmatrix__rowdesc",
  lock: "kapi-setmatrix__lock",
  cell: "kapi-setmatrix__cell",
  cellLabel: "kapi-setmatrix__celllabel",
  control: "kapi-setmatrix__control",
  saving: "kapi-setmatrix__saving",
  unavailable: "kapi-setmatrix__none"
} as const);
