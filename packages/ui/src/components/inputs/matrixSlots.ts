import { defineSlots } from "../slotsLogic";

/**
 * Partes de `matrix` (ver `slotCatalog.ts`).
 *
 * `root` es el `<fieldset>` y `table` la tabla. `head` es la fila de encabezados, con `corner` (la
 * celda vacía sobre los enunciados) y un `columnHeader` por columna. `body` agrupa las filas: cada
 * `row` lleva su `rowHeader` (el enunciado: `rowLabel` es su texto y `mark` la marca de fila
 * inválida) y un `cell` por columna. El control de la celda es un `KapiRadio` o `KapiCheckbox`, con
 * sus propias partes; `optionLabel` es el rótulo de la columna dentro de su etiqueta, el que se ve
 * en el ancho angosto. `columnDescription` es la aclaración de una columna (`description`), en su
 * encabezado y dentro de `optionLabel`.
 */
export const MATRIX_SLOTS = defineSlots("matrix", {
  root: "kapi-matrix",
  table: "kapi-matrix__table",
  head: "kapi-matrix__head",
  corner: "kapi-matrix__corner",
  columnHeader: "kapi-matrix__colhead",
  body: "kapi-matrix__body",
  row: "kapi-matrix__row",
  rowHeader: "kapi-matrix__rowhead",
  rowLabel: "kapi-matrix__rowlabel",
  mark: "kapi-matrix__mark",
  cell: "kapi-matrix__cell",
  optionLabel: "kapi-matrix__optlabel",
  columnDescription: "kapi-matrix__coldesc"
} as const);
