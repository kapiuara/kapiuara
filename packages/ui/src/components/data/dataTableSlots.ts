import { defineSlots } from "../slotsLogic";

/**
 * Partes de `dataTable` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que
 * su CSS lo siga.
 *
 * `KapiDataTable` es la tabla sin selección, menús, filtro, paginación ni virtualización, y reusa
 * las clases de `KapiTable` (`.kapi-table-shell`, `.kapi-table2`, `.kapi-cell__*`,
 * `.kapi-actcol__in`). **Tabla propia, igual que `offcanvas` y `splitModal` sobre
 * `kapi-modal__*`:** misma clase, `data-slot` propio. Era seguro porque el archivo no emitía
 * `data-slot` ni usaba `slot()` (medido: cero), así que el único costo —que un
 * `[data-slot="table-*"]` no la alcance— cae sobre algo que nadie pudo haber usado, y las clases
 * sí la siguen alcanzando.
 *
 * `cell`/`cellValue`/`cellCopy` las dibuja `renderCell` (`tableCells.tsx`), compartido con
 * `KapiTable`, y llegan enhebradas como prop obligatoria sin default: el `data-slot` lo pone el
 * dueño, no el renderer, así que dice cuál de las dos tablas dibujó el elemento.
 *
 * Sin partes para el encabezado ni para el esqueleto: sus clases (`is-sticky`, `is-sortable`,
 * `kapi-table-skrow`, `kapi-thsort`) las arman recetas compartidas con `KapiTable`
 * (`cellClass`, `headerContent`) y no son del bloque de ninguno de los dos.
 *
 * `cardSort*` es el «Ordenar por» del modo tarjeta, dibujado por `TableCardSort` (compartido con
 * `KapiTable`), con las partes de esta tabla.
 *
 * `scrollArea: null`: la clase de la zona que scrollea la arma `tableWrapClass` según qué borde
 * corta. El caso que ya resolvió `table.scrollArea`.
 */
export const DATA_TABLE_SLOTS = defineSlots("dataTable", {
  root: "kapi-table-shell",
  scrollArea: null,
  table: "kapi-table2",
  cell: "kapi-cell",
  cellValue: "kapi-cell__v",
  cellCopy: "kapi-cell__copy",
  cellSecondary: "kapi-cell-stack__sub",
  rowActions: "kapi-actcol__in",
  cardSort: "kapi-cardsort",
  cardSortLabel: "kapi-cardsort__label",
  cardSortSelect: "kapi-cardsort__select",
  cardSortDirection: "kapi-cardsort__dir"
} as const);
