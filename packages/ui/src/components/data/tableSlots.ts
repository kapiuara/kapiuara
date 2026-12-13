import { defineSlots } from "../slotsLogic";

/**
 * Partes de `table` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * **Las partes de la fila las dibuja código interno y llegan enhebradas.** `cell`/`cellValue`/
 * `cellCopy` las dibuja `renderCell` (`tableCells.tsx`), y `expandButton`/`rowActions`/
 * `rowMenuButton` la fila (`KapiTableRow.tsx`): las dos reciben los `KapiSlotAttrs` ya resueltos
 * como prop OBLIGATORIA sin default, así el compilador le reclama el enhebrado a un dueño nuevo en
 * vez de dejarlo perder `classNames` en silencio.
 *
 * `renderCell` lo comparten `KapiTable` y `KapiDataTable`, y **cada uno nombra el elemento con su
 * propia tabla** (`table-cell-copy` y `dataTable-cell-copy`, la misma clase `.kapi-cell__copy`).
 * Es el precedente de `CtxSlidingList`, no el de `kapi-ctxmenu`: ahí el renderer no reenvía
 * `data-*` y hubo que elegir un solo nombre, acá el renderer recibe las partes de su dueño, así que
 * los dos componentes públicos conservan las tres caras del contrato —`data-slot`, `classNames` y
 * la clase— y el `data-slot` sigue contestando qué componente dibujó el elemento.
 *
 * `rowMenuButton: null`: el botón ⋯ se dibuja con la clase `kapi-actcol__dots`, pero NINGÚN CSS del
 * paquete la estiliza (hereda de `.kapi-actcol__in button`). La clase se sigue emitiendo por si una
 * app la apunta desde afuera, y la parte queda direccionable por `data-slot` y por `classNames`.
 * Mismo caso que `menuButton.chevron`.
 *
 * `pagination` es sólo la RAÍZ del pie: sus botones y su rango son partes de `pagination`, la tabla
 * del componente público que dibuja ese marcado (`KapiPagination`). Ver `paginationSlots.ts`.
 *
 * `cardSort*` es el «Ordenar por» del modo tarjeta (`mobileCards`): lo dibuja `TableCardSort`
 * (`tableCardSort.tsx`), compartido con `KapiDataTable`, y recibe las partes resueltas como las celdas.
 *
 * Las clases planas que el escáner del gate no ve y que acá NO son partes: `kapi-expandcol` (la
 * celda de la columna de expandir) y `kapi-actcol` (la de acciones) las dibujan tres lugares cada
 * una —encabezado, esqueleto y fila—, y `kapi-cell-clamp` sólo existe con `clamp`. Se alcanzan por
 * la clase; la parte que se retoca es el botón o el contenido de adentro.
 */
export const TABLE_SLOTS = defineSlots("table", {
  root: "kapi-table-shell",
  toolbar: "kapi-tabletools",
  toolbarLabel: "kapi-tabletools__label",
  toolbarChevron: "kapi-tabletools__chevron",
  columnsMenu: "kapi-tabletools__menu",
  columnsBackdrop: "kapi-dropdown__backdrop",
  scrollArea: null,
  table: "kapi-table2",
  datasetNotice: "kapi-table__dataset",
  expandButton: "kapi-expandcol__btn",
  cell: "kapi-cell",
  cellValue: "kapi-cell__v",
  cellCopy: "kapi-cell__copy",
  cellSecondary: "kapi-cell-stack__sub",
  rowActions: "kapi-actcol__in",
  rowMenuButton: null,
  pagination: "kapi-tablefoot",
  cardSort: "kapi-cardsort",
  cardSortLabel: "kapi-cardsort__label",
  cardSortSelect: "kapi-cardsort__select",
  cardSortDirection: "kapi-cardsort__dir"
} as const);
