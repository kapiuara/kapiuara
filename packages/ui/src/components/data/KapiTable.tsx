import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Key,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type UIEvent,
  type ReactNode
} from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Columns3,
  Copy,
  Download,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Search
} from "lucide-react";
import { downloadBlob } from "../../hooks/downloadLogic";
import { useDragScroll } from "../../hooks/useDragScroll";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import { useAsyncTasks } from "../../hooks/useAsyncTasks";
import { rafThrottle } from "../../hooks/rafThrottle";
import { placementViewport } from "../../hooks/viewportInsetLogic";
import {
  draftStickyLefts,
  draftStickyRights,
  needsDraftLeftPaint,
  endResizeDrag,
  moveResizeDrag,
  startResizeDrag,
  type ResizeDrag
} from "./tableResizeLogic";
import {
  datasetActionLabel,
  datasetHintLabel,
  datasetNoticeState,
  datasetSelectedLabel
} from "./datasetSelectionLogic";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { KapiBulkBar } from "../feedback/KapiBulkBar";
import { KapiPaginationFooter } from "./KapiPaginationFooter";
import { DEFAULT_TABLE_FILTER_LABELS, KapiTableFilter } from "./KapiTableFilter";
import { formatCount } from "../../hooks/numberFormatLogic";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import { KapiChecklist, type KapiChecklistItem } from "../inputs/KapiChecklist";
import { KapiInput } from "../inputs/KapiInput";
import {
  CHECKBOX_COL_WIDTH,
  CHECKBOX_PRESETS_COL_WIDTH,
  computePagination,
  computeStickyOffsets,
  computeStickyRightOffsets,
  firstRightStickyIndex,
  lastStickyIndex,
  stickySideOf,
  selectOnlyWithin,
  buildCsv,
  clampColumnWidth,
  csvFileName,
  csvHeaderOf,
  filterRows,
  filterSearchColumns,
  computeVisibleRange,
  DEFAULT_MIN_COLUMN_WIDTH,
  nextScrollWindow,
  effectiveColumnWidth,
  EXPANDER_COL_WIDTH,
  nextSortState,
  resizeColumn,
  RESIZE_KEY_STEP,
  selectionState,
  sortRowsByColumn,
  toggleAllIds,
  toggleColumnVisibility,
  toggleId,
  setColumnPin,
  setSidePins,
  columnsPanelPlace,
  headerMenuActions,
  pinColumns,
  stickyKeysOf,
  tableWrapClass,
  visibleColumnsOf,
  type KapiTableColumnPinning,
  type KapiTableHeaderAction,
  type KapiTableSticky,
  type KapiTableStickySide,
  type KapiTableColumnVisibility,
  type KapiTableColumnWidths,
  type ScrollWindow,
  type KapiTableSortState,
  type KapiTableSortValue,
  type KapiTableFilterState,
  readCell,
  rowSelectLabel
} from "./tableLogic";
import { joinClasses, type KapiRootProps } from "../rootProps";
import "../overlays/overlays.css";
import "./KapiTable.css";
import type { KapiLabelsOverride } from "../labelsLogic";

export type {
  KapiTableSortDirection,
  KapiTableSortState,
  KapiTableSortValue,
  KapiTableFilterState
} from "./tableLogic";

/** Valor primitivo de una celda para copiar, filtrar o exportar (`null`/`undefined` = vacío). */
export type KapiTableCellValue = string | number | boolean | Date | null | undefined;

/** Lo común a toda columna de `KapiTable<T>` (todo salvo `key` y `render`). */
type KapiTableColumnBase<T> = {
  /** Encabezado de la columna. */
  label: ReactNode;
  /** Ancho en px. En columnas `sticky` fija el ancho y el offset de las vecinas fijas. */
  width?: number;
  /**
   * Clava la columna a un borde: `true` o `"left"` a la izquierda (después de la columna de checkboxes,
   * si hay), `"right"` a la derecha (antes de la columna de acciones, que siempre va última). Con fijado
   * (`columnPinning` o `pinnedColumns`) es el valor inicial y las fijadas se juntan contra su borde.
   */
  sticky?: KapiTableSticky;
  /** Absorbe el ancho sobrante (permite wrap). Pensada para UNA columna. */
  flex?: boolean;
  /** Alineación del contenido de la celda y del encabezado. */
  align?: "left" | "center" | "right";
  /** Muestra el botón copiar al hacer hover sobre la celda. */
  copyable?: boolean;
  /** Valor a copiar (default: `row[key]`). */
  copyValue?: (row: T) => KapiTableCellValue;
  /** Click en el header ordena asc/desc/ninguno. */
  sortable?: boolean;
  /** Valor por el que se ordena (default: `row[key]`). */
  sortValue?: (row: T) => KapiTableSortValue;
  /** Se puede ocultar desde el menú "Columnas". Default `true`; con `false` nunca se oculta. */
  hideable?: boolean;
  /** Se puede redimensionar arrastrando el borde. Default: el valor de `resizableColumns`. */
  resizable?: boolean;
  /** Ancho mínimo (px) al redimensionar. Default 60. */
  minWidth?: number;
  /** Entra en el filtro de la tabla (en "Todas" y en el selector de columna). Default `true`. */
  filterable?: boolean;
  /** Texto con el que compara el filtro, p. ej. para celdas que muestran un badge (default: `row[key]`). */
  filterValue?: (row: T) => KapiTableCellValue;
  /** Valor exportado al CSV (default: `copyValue` o `row[key]`). */
  csvValue?: (row: T) => KapiTableCellValue;
};

/**
 * Columna de `KapiTable<T>`. Sin `render`, `key` tiene que ser una propiedad de la fila (es lo que se
 * muestra, y un error de tipeo no compila); con `render`, `key` es un identificador libre.
 */
export type KapiTableColumn<T> = KapiTableColumnBase<T> &
  (
    | {
        /** Propiedad de la fila que se muestra; también identifica la columna. */
        key: keyof T & string;
        /** Sin `render`, la celda muestra `row[key]`. */
        render?: undefined;
      }
    | {
        /** Identifica la columna (anchos, visibilidad, orden, filtro). */
        key: string;
        /** Contenido de la celda. */
        render: (row: T) => ReactNode;
      }
  );

/**
 * Lo que la persona ve en la tabla en este momento. Lo reciben `onRefresh`, cada `toolbarActions` y
 * `toolbar` como función, para pedirle al servidor exactamente esa vista (exportar a PDF o Excel,
 * recargar con los mismos filtros…).
 */
export type KapiTableContext<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = {
  /** Columnas visibles, en el orden en que se ven (las fijadas incluidas). */
  columns: KapiTableColumn<T>[];
  /** Claves de las columnas ocultas. */
  hiddenColumns: string[];
  /** Anchos que el usuario fijó al redimensionar (px por clave). */
  columnWidths: KapiTableColumnWidths;
  /** Columnas fijadas por borde. */
  pinnedColumns: KapiTableColumnPinning;
  /** Orden actual (`null` sin orden). */
  sort: KapiTableSortState | null;
  /** Filtro de texto actual. */
  filter: KapiTableFilterState;
  /** Ids seleccionados. */
  selectedIds: T[K][];
  /** Filas filtradas y ordenadas como se ven (con paginación, la página que llegó en `rows`). */
  rows: T[];
  /** Paginación actual, o `null` si la tabla no pagina. */
  pagination: { page: number; pageSize: number; total: number } | null;
};

/**
 * Acción de la barra o del menú: recibe el contexto visible y una señal que se aborta si la tabla se
 * desmonta. Si devuelve una promesa, el botón queda ocupado (spinner, sin doble disparo) hasta que
 * termine; si la promesa falla, se libera y el error va a la consola.
 */
export type KapiTableActionHandler<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = (
  context: KapiTableContext<T, K>,
  options: { signal: AbortSignal }
) => unknown;

/** Ítem de un desplegable de `toolbarActions`: una acción, un separador o un título de sección. */
export type KapiTableActionItem<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> =
  | { sep: true }
  | { header: string }
  | {
      /** Identificador estable del ítem. */
      id: string;
      /** Texto del ítem. */
      label: string;
      /** Ícono antes del texto. */
      icon?: ReactNode;
      /** Lo marca como acción destructiva. */
      danger?: boolean;
      /** Lo deshabilita. */
      disabled?: boolean;
      /** Qué hace al elegirlo. */
      onAction: KapiTableActionHandler<T, K>;
    };

/** Botón de la barra de la tabla (`toolbarActions`): con `onAction` es un botón; con `items`, un desplegable. */
export type KapiTableAction<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = {
  /** Identificador estable (también es la clave de su estado "ocupado"). */
  id: string;
  /** Texto del botón. */
  label: string;
  /** Ícono antes del texto (se reemplaza por un spinner mientras corre). */
  icon?: ReactNode;
  /** Lo deshabilita; como función se decide con el contexto (por ejemplo, sin selección). */
  disabled?: boolean | ((context: KapiTableContext<T, K>) => boolean);
} & (
  | { onAction: KapiTableActionHandler<T, K>; items?: never }
  | { items: KapiTableActionItem<T, K>[]; onAction?: never }
);

/** Opciones de "Exportar CSV". */
export type KapiTableCsvOptions<T = never> = {
  /** Nombre del archivo (se agrega `.csv` si falta). Default `"tabla.csv"`. */
  fileName?: string;
  /** Separador de campos. Default `","`. */
  separator?: string;
  /**
   * Filas a exportar en vez de las que muestra la tabla (p. ej. el conjunto completo cuando la tabla
   * recibe solo una página). Se exportan tal cual, en ese orden; una función se llama al exportar.
   * Sin esta opción, las filas filtradas y ordenadas que recibe la tabla.
   */
  rows?: ReadonlyArray<T> | (() => ReadonlyArray<T>) | undefined;
};

/** Textos de la tabla (accesibilidad y header de acciones). */
export type KapiTableLabels = {
  /** Contenido sin filas (lo pisa `emptyMessage`). */
  empty: string;
  /** Contenido durante la carga con `loadingRows={0}` (lo pisa `loadingMessage`). */
  loading: string;
  selectAll: string;
  /** Nombre accesible del menú de la cabecera con las condiciones de `selectionPresets`. */
  selectMatching: string;
  /** Checkbox de una fila sin etiqueta propia: "Seleccionar fila 3". */
  selectRow: string;
  /** Checkbox de una fila con etiqueta (`rowLabel` o la primera columna): "Seleccionar Ana". */
  selectRowNamed: string;
  copy: string;
  actions: string;
  moreActions: string;
  sortBy: string;
  rowsPerPage: string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  expandRow: string;
  /** Cabecera de la columna de expandir: no se ve, la leen los lectores de pantalla. */
  expandColumn: string;
  columns: string;
  /** Buscador del panel "Columnas" (aparece con más de 6 columnas). */
  searchColumns: string;
  /** Grupo del menú "Columnas" que muestra u oculta columnas (solo se titula si también hay fijado). */
  showColumns: string;
  /** Grupo del menú "Columnas" (y acción del encabezado) que fija columnas a la izquierda (`columnPinning`). */
  pinColumns: string;
  /** Grupo del menú "Columnas" (y acción del encabezado) que fija columnas a la derecha (`columnPinning`). */
  pinColumnsRight: string;
  /** Nombre accesible del menú del encabezado (`headerMenu`), seguido del nombre de la columna. */
  columnActions: string;
  /** Menú del encabezado: ordenar de menor a mayor. */
  sortAsc: string;
  /** Menú del encabezado: ordenar de mayor a menor. */
  sortDesc: string;
  /** Menú del encabezado: quitar el orden de la columna. */
  sortClear: string;
  /** Menú del encabezado: soltar una columna fijada. */
  unpinColumn: string;
  /** Menú del encabezado: ocultar la columna. */
  hideColumn: string;
  resizeColumn: string;
  filter: string;
  /** Nombre accesible de la región `role="search"` del filtro. Dos tablas filtrables en la misma
   *  página necesitan nombres distintos para que sus regiones se distingan. Se reenvía tal cual a
   *  `KapiTableFilter`, que define el default. */
  region: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Conector "N de M": contador del filtro y rango del footer ("1–10 de 42"). */
  of: string;
  exportCsv: string;
  /** Botón e ítem del menú contextual que recargan la tabla (`onRefresh`). */
  refresh: string;
  /** Botón de deshacer del aviso «ya extendida al dataset» (`dataset.onClear`). */
  datasetClear: string;
};

export const DEFAULT_TABLE_LABELS: KapiTableLabels = {
  // El default de la región lo define el filtro: acá sólo se reenvía, para no duplicar el texto.
  region: DEFAULT_TABLE_FILTER_LABELS.region,
  empty: "Sin resultados",
  loading: "Cargando…",
  selectAll: "Seleccionar todo",
  selectMatching: "Seleccionar por condición",
  selectRow: "Seleccionar fila",
  selectRowNamed: "Seleccionar",
  copy: "Copiar",
  actions: "Acciones",
  moreActions: "Más acciones",
  sortBy: "Ordenar por",
  rowsPerPage: "Filas por página",
  firstPage: "Primera página",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  lastPage: "Última página",
  expandRow: "Expandir fila",
  expandColumn: "Expandir",
  columns: "Columnas",
  searchColumns: "Buscar columna",
  showColumns: "Mostrar",
  pinColumns: "Fijar a la izquierda",
  pinColumnsRight: "Fijar a la derecha",
  columnActions: "Acciones de la columna",
  sortAsc: "Orden ascendente",
  sortDesc: "Orden descendente",
  sortClear: "Quitar orden",
  unpinColumn: "Desfijar",
  hideColumn: "Ocultar columna",
  resizeColumn: "Redimensionar columna",
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de",
  exportCsv: "Exportar CSV",
  refresh: "Recargar",
  datasetClear: "Deshacer"
};

/** Lo común a toda condición del menú de selección. */
type KapiTableSelectionPresetCommon = {
  /** Identificador estable de la condición. */
  id: string;
  /** Texto del ítem en el menú. */
  label: string;
  /** Ícono (lucide-react) antes del texto. Con `pending` lo reemplaza un indicador de carga. */
  icon?: ReactNode | undefined;
  /**
   * «El número todavía no llegó»: deshabilita el ítem, lo anuncia como cargando y lo muestra **sin**
   * su contador, porque un número a medio traer sería mentira. El `await` es del consumidor.
   */
  pending?: boolean | undefined;
};

/**
 * Una condición con nombre del menú de selección de la cabecera ("Presentada", "Demoradas"…).
 *
 * Dos formas excluyentes. La local cuenta y resuelve con las filas que la tabla conoce. La remota
 * existe porque un número que NO sale de esas filas tampoco puede resolverse con esas filas: si el
 * contador lo da el servidor, el clic también es del consumidor, o el menú mostraría 1240 y
 * seleccionaría 12. La tabla no hace ningún pedido ni espera nada: el consumidor resuelve y la tabla
 * sólo muestra (`count`, `pending`).
 */
export type KapiTableSelectionPreset<T> =
  | (KapiTableSelectionPresetCommon & {
      /** Decide si una fila cumple la condición. Las filas que `isRowSelectable` rechaza nunca se seleccionan. */
      match: (row: T) => boolean;
      /** No existe en una condición local: el número sale de contar las filas con `match`. */
      count?: undefined;
      /** No existe en una condición local: elegirla tilda las filas que cumplen `match`. */
      onSelect?: undefined;
    })
  | (KapiTableSelectionPresetCommon & {
      /** Total que cumple la condición fuera de la tabla (p. ej. el que contestó el servidor); se muestra tal cual. */
      count: number;
      /** Resuelve la selección. La tabla no toca `selectedIds` por esta vía: el modo es del consumidor. */
      onSelect: () => void;
      /** No existe en una condición remota: la tabla no cuenta filas para ella. */
      match?: undefined;
    });

/**
 * «Seleccionar todo el dataset»: la tabla ofrece el gesto y el número; el consumidor es dueño del
 * significado. `selectedIds` sigue siendo «exactamente estos ids» y la tabla nunca lo toca por esta vía.
 */
export type KapiTableDataset = {
  /** Filas del dataset completo, más allá de las que la tabla recibe. Típicamente el mismo `total` de `pagination`. */
  total: number;
  /** Se llama al aceptar extender la selección al dataset completo. La tabla NO toca `selectedIds`: el estado «todas» es del consumidor. */
  onSelect: () => void;
  /** `true` cuando el consumidor ya extendió la selección al dataset. */
  selected?: boolean | undefined;
  /** Vuelve a la selección que la tabla tiene. Sin esto el aviso extendido no ofrece deshacer. */
  onClear?: (() => void) | undefined;
  /** Texto del aviso de oferta. Default `datasetHintLabel`. */
  hintLabel?: ((shown: number, total: number) => string) | undefined;
  /** Texto de la acción que extiende. Default `datasetActionLabel`. */
  actionLabel?: ((total: number) => string) | undefined;
  /** Texto del aviso ya extendido. Default `datasetSelectedLabel`. */
  selectedLabel?: ((total: number) => string) | undefined;
};

/** Paginación presentacional: la tabla NO recorta `rows`, el padre pasa la página actual. */
export type KapiTablePagination = {
  /** Página actual (desde 1). */
  page: number;
  pageSize: number;
  /** Total de filas (de todas las páginas). */
  total: number;
  onPageChange: (page: number) => void;
  /** Con `onPageSizeChange`, muestra el selector de filas por página. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  /**
   * Muestra los botones de primera y última página junto a anterior y siguiente.
   * @default true
   */
  showEdges?: boolean | undefined;
};

/** `className`/`style`/`id` (`KapiRootProps`) van a la carcasa `.kapi-table-shell` (herramientas + tabla + pie). */
/**
 * Lo que puede ser el valor de una fila que la identifica. Es `string | number` y no `unknown` a
 * propósito: un id viaja a la URL, entra en un `Set` y se compara por identidad, y una fecha o un
 * objeto fallan las tres cosas en silencio.
 */
export type KapiTableKey = string | number;

/**
 * Las claves de `T` que SIRVEN como identificador: las que valen `string | number`.
 *
 * Es el default de `K`, y ése es el punto. `KapiTable` infiere `K` de `keyField`… pero sólo si el
 * consumidor no escribe ningún argumento de tipo: TypeScript no infiere «el resto», así que al
 * escribir uno —que es lo natural, porque `columns` ya pide el tipo de la fila— los demás caen a
 * su default. Con el default viejo, `keyof T`, `selectedIds` pasaba a ser la unión de TODOS los
 * campos de la fila: con una fila que tiene un `Date`, los ids quedaban `string | number | Date` y
 * un estado `number[]` dejaba de tipar sin que se entendiera por qué.
 *
 * Acotando el default a las claves identificables, el peor caso es `string | number` —que es lo
 * que un id puede ser— en vez de la fila entera. De paso, `keyField` deja de aceptar una columna
 * que nunca pudo ser clave.
 */
export type KapiTableKeyField<T> = {
  [P in keyof T]-?: T[P] extends KapiTableKey ? P : never;
}[keyof T];

export type KapiTableProps<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = KapiRootProps & {
  /** Definición de columnas (clave, encabezado, render, orden, filtro, ancho…). */
  columns: ReadonlyArray<KapiTableColumn<T>>;
  /** Filas a mostrar. */
  rows: ReadonlyArray<T>;
  /** Propiedad con el id único de la fila. Default `"id"`. */
  keyField?: K;
  /** Alto máximo del área con scroll. Se ignora con `fill`. */
  maxHeight?: CSSProperties["maxHeight"];
  /**
   * Ocupa el 100% del alto del padre (que debe tener alto definido): el área de filas se estira y
   * scrollea internamente, y el footer queda fijo abajo. Con `fill`, `maxHeight` se ignora.
   */
  fill?: boolean;
  /** Dónde se muestra la barra de acciones masivas: arriba (estilo Gmail) o abajo. Default `"bottom"`. */
  bulkActionsPlacement?: "top" | "bottom";
  /** Textos fijos de la tabla (selección, paginación, columnas, filtro…). */
  labels?: KapiLabelsOverride<KapiTableLabels> | undefined;
  /**
   * Contenido propio en la zona de herramientas, después del filtro y antes de CSV y columnas. Abre la
   * zona aunque no haya filtro ni CSV ni columnas; `null`, `undefined` o `false` no muestran nada.
   */
  toolbar?: ReactNode | ((context: KapiTableContext<T, K>) => ReactNode) | undefined;
  /**
   * Botones propios de la barra, antes de Recargar, CSV y columnas: async (spinner mientras corre) o
   * desplegables con `items` (separadores y títulos incluidos). Reciben el contexto visible.
   */
  toolbarActions?: KapiTableAction<T, K>[] | undefined;
  /**
   * Muestra "Recargar" en la barra y en el menú contextual de la tabla. Recibe el contexto visible y una
   * señal; mientras la promesa no termina, el botón queda ocupado.
   */
  onRefresh?: KapiTableActionHandler<T, K> | undefined;
  /** Columna de acciones: contenido custom por fila (botones). */
  actions?: (row: T) => ReactNode;
  /** Agrega el botón ⋯ en la columna de acciones, con estos ítems. */
  rowMenu?: (row: T) => KapiMenuItem[];
  /** Menú contextual de la tabla (doble click derecho). */
  contextMenu?: KapiMenuItem[];
  /** Se llama tras copiar una celda. */
  onCopy?: (value: unknown) => void;
  /** Columna de checkboxes. */
  selectable?: boolean;
  /** Con `selectable`: click en cualquier parte de la fila alterna la selección. */
  rowSelect?: boolean;
  /**
   * Con `selectable`: etiqueta de la fila para el nombre accesible de su checkbox ("Seleccionar {etiqueta}").
   * Default: el texto de la primera columna visible si es texto/número; si no, "Seleccionar fila N".
   */
  rowLabel?: (row: T) => string;
  /** Selección controlada. Sin esta prop la tabla maneja su propio estado. */
  selectedIds?: ReadonlyArray<T[K]>;
  /** Recibe los ids seleccionados cada vez que cambia la selección (controlada o no). */
  onSelectedIdsChange?: (ids: Array<T[K]>) => void;
  /** Con `selectable` y selección no vacía: barra sticky de acciones masivas con las acciones que devuelve esta función. La barra es densa: pasale `size="sm"` a los controles para que queden a la altura de su "Limpiar". */
  bulkActions?: (ctx: { ids: Array<T[K]>; clear: () => void }) => ReactNode;
  /** Con `selectable`: Shift+clic selecciona (o deselecciona) el rango desde la última fila tildada. Default `true`. */
  rangeSelect?: boolean;
  /**
   * Con `selectable`: condiciones con nombre en un menú junto al checkbox de la cabecera. Elegir una deja
   * seleccionadas exactamente las filas que la cumplen entre las que la tabla recibe; lo seleccionado fuera
   * de ellas (otra página, otra búsqueda) se conserva. Una condición sin coincidencias queda deshabilitada.
   * Cada ítem muestra cuántas filas cumple: «Presentada (12)». Es exactamente lo que va a seleccionar el clic,
   * así que cuenta las filas que la tabla TIENE (ya filtradas y seleccionables), no las del dataset completo:
   * con `manualFilter`, paginación o filas que vienen del servidor, el número es el de la página o el
   * resultado recibido. Una condición sin filas muestra «(0)».
   */
  selectionPresets?: ReadonlyArray<KapiTableSelectionPreset<NoInfer<T>>> | undefined;
  /** Renderiza sólo las filas visibles (altura fija `rowHeight`). */
  virtual?: boolean;
  /** Alto fijo de fila en px para `virtual`. */
  rowHeight?: number;
  /** Orden controlado (`null` = sin orden). Sin esta prop la tabla maneja su propio estado. */
  sort?: KapiTableSortState | null;
  /** Orden inicial sin control. */
  defaultSort?: KapiTableSortState | null;
  /** Se llama al cambiar el orden desde el header. */
  onSortChange?: (sort: KapiTableSortState | null) => void;
  /** No reordena localmente (el servidor ya ordenó); el header igual emite `onSortChange`. */
  manualSort?: boolean;
  /** Footer de paginación (modo servidor/presentacional). */
  pagination?: KapiTablePagination;
  /**
   * Ofrece extender la selección al dataset completo (modelo Gmail): con todo lo que la tabla tiene
   * seleccionado y más filas afuera, aparece una franja «Seleccionaste las 10 de esta página» con la
   * acción «Seleccionar las 1.234 del total». Aceptar es un modo, no una lista de ids: la tabla sólo
   * avisa con `dataset.onSelect` y `selectedIds` no cambia; el estado «todas» lo resuelve el consumidor.
   */
  dataset?: KapiTableDataset | undefined;
  /** Reemplaza las filas por un estado de carga. */
  loading?: boolean;
  /** Cantidad de filas skeleton durante la carga (default 5). Con `0` se muestra el spinner con `loadingMessage`. */
  loadingRows?: number;
  /** Envuelve la tabla (y su paginación) en una card. Default `false`. */
  card?: boolean;
  /** Contenido cuando no hay filas. Default `labels.empty` ("Sin resultados"); `null` no muestra nada. */
  emptyMessage?: ReactNode;
  /** Contenido durante la carga. Default `labels.loading` ("Cargando…"); `null` no muestra nada. */
  loadingMessage?: ReactNode;
  /** Con `selectable`: define qué filas se pueden seleccionar (default: todas). */
  isRowSelectable?: (row: T) => boolean;
  /** Fila expandible: contenido que se muestra bajo la fila. No aplica con `virtual`. */
  renderSubComponent?: (row: T) => ReactNode;
  /** Expansión controlada. Sin esta prop la tabla maneja su propio estado. */
  expandedIds?: ReadonlyArray<T[K]>;
  /** Recibe los ids expandidos cada vez que cambia la expansión (controlada o no). */
  onExpandedIdsChange?: (ids: Array<T[K]>) => void;
  /** `card`: filas blandas y espaciadas, look de listado. Sólo visual; no cambia el comportamiento. */
  density?: "default" | "card";
  /** Resalta la fila al pasar el mouse (fondo tenue). Opt-in: apagado por defecto. */
  rowHover?: boolean;
  /** Muestra el botón "Columnas" (menú para mostrar/ocultar columnas `hideable`). */
  columnToggle?: boolean;
  /** Visibilidad controlada (`key → mostrada`; ausente = visible). Sin esta prop la tabla maneja su estado. */
  columnVisibility?: KapiTableColumnVisibility;
  /** Visibilidad inicial sin control. */
  defaultColumnVisibility?: KapiTableColumnVisibility;
  /** Se llama al mostrar u ocultar columnas. */
  onColumnVisibilityChange?: (visibility: KapiTableColumnVisibility) => void;
  /** Suma al menú "Columnas" fijar columnas a la izquierda o a la derecha: el usuario elige cuáles y dónde. */
  columnPinning?: boolean;
  /**
   * Columnas fijadas controladas, por borde (`{ left, right }`; manda sobre `sticky`). Se dibujan las de
   * la izquierda, las libres y las de la derecha, cada grupo en el orden de `columns`; la de acciones
   * va siempre última. Sin esta prop la tabla maneja su estado.
   */
  pinnedColumns?: KapiTableColumnPinning;
  /** Fijadas iniciales sin control. Default: las columnas `sticky`, por lado. */
  defaultPinnedColumns?: KapiTableColumnPinning;
  /** Se llama al fijar, soltar o cambiar de lado una columna, con las claves fijadas por borde. */
  onPinnedColumnsChange?: (pinned: KapiTableColumnPinning) => void;
  /**
   * Click derecho (o tecla de menú) en un encabezado: atajos para ordenar, fijar (`columnPinning`) y
   * ocultar (`columnToggle`) esa columna, con los mismos estados y callbacks que el header y el menú
   * "Columnas". Un click derecho que arrastra sigue moviendo el scroll y no abre nada.
   */
  headerMenu?: boolean;
  /** Habilita el redimensionado por arrastre en todas las columnas (salvo `resizable: false`). */
  resizableColumns?: boolean;
  /** Anchos controlados (`key → px`). Sin esta prop la tabla maneja su estado. */
  columnWidths?: KapiTableColumnWidths;
  /** Anchos iniciales sin control. */
  defaultColumnWidths?: KapiTableColumnWidths;
  /** Se llama al soltar un redimensionado, con los anchos confirmados. */
  onColumnWidthsChange?: (widths: KapiTableColumnWidths) => void;
  /**
   * Filtro de la tabla: un campo de texto y, al lado, la columna donde buscar ("Todas" por defecto =
   * columnas visibles con `filterable` distinto de `false`). Cada palabra tiene que aparecer en alguna
   * de esas columnas, sin distinguir mayúsculas ni acentos. Con filtro activo muestra "N de M".
   */
  filterable?: boolean;
  /** Filtro controlado (`column: null` = todas). Sin esta prop la tabla maneja su estado. */
  filter?: KapiTableFilterState;
  /** Filtro inicial sin control. */
  defaultFilter?: KapiTableFilterState;
  /** Se llama al cambiar el filtro (con `manualFilter`, con debounce mientras se tipea). */
  onFilterChange?: (filter: KapiTableFilterState) => void;
  /** Modo servidor: no filtra localmente; sólo emite `onFilterChange` (para backends paginados). */
  manualFilter?: boolean;
  /** Debounce (ms) del texto con `manualFilter`. Default 300. */
  filterDebounce?: number;
  /**
   * Botón "Exportar CSV": baja las filas filtradas y ordenadas con las columnas visibles (o las `rows`
   * de las opciones, para exportar todo cuando la tabla recibe solo una página).
   */
  exportCsv?: boolean | KapiTableCsvOptions<T>;
  /**
   * Modo tarjeta automático: cuando la tabla mide menos de 600px de ancho (mobile o un panel
   * angosto), cada fila se muestra como una tarjeta con "columna: valor". No aplica con `virtual`.
   */
  mobileCards?: boolean;
};

const INTERACTIVE = "button, a, input, select, textarea, label, [role=button]";
const DEFAULT_VIEW_HEIGHT = 600;
const DEFAULT_LOADING_ROWS = 5;
/** Bar widths (px) cycled across fixed-width columns so skeleton rows don't look uniform. */
const SKELETON_WIDTHS = [96, 72, 84, 60];

const EMPTY_FILTER: KapiTableFilterState = { text: "", column: null };

const copyToClipboard = (value: unknown, onCopy?: (value: unknown) => void) => {
  try {
    void navigator.clipboard?.writeText(String(value))?.catch(() => undefined);
  } catch {
    /* sin permiso de portapapeles: no rompemos la UI */
  }
  onCopy?.(value);
};

/** Caja de la columna: sin override reproduce el comportamiento original. */
/** Escapa una key de columna para usarla en un selector de atributo. */
const cssEscape = (value: string): string =>
  typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/["\\]/g, "\\$&");

const columnBoxStyle = <T,>(
  c: KapiTableColumn<T>,
  kind: "th" | "td",
  widths: KapiTableColumnWidths
): CSSProperties => {
  const override = widths[c.key];
  if (override !== undefined) return { width: override, minWidth: override, maxWidth: override };
  if (kind === "th")
    return {
      width: c.flex ? "100%" : c.width,
      minWidth: c.width,
      maxWidth: c.sticky ? c.width : undefined
    };
  return {
    width: c.sticky ? c.width : c.flex ? "100%" : undefined,
    maxWidth: c.sticky ? c.width : undefined
  };
};

/** Geometría de las columnas fijas, compartida por encabezado, filas y esqueleto (memoizada). */
type StickyLayout = {
  /** `left` de cada columna fija a la izquierda (índice visible). */
  lefts: ReadonlyArray<number | undefined>;
  /** `right` de cada columna fija a la derecha (índice visible). */
  rights: ReadonlyArray<number | undefined>;
  /** Última fija a la izquierda: dibuja la sombra de ese borde. */
  lastLeft: number;
  /** Primera fija a la derecha: dibuja la sombra de ese borde (y Acciones deja de dibujarla). */
  firstRight: number;
};

const cellClass = <T,>(c: KapiTableColumn<T>, i: number, layout: StickyLayout) => {
  const side = stickySideOf(c.sticky);
  return joinClasses(
    side && "is-sticky",
    side === "right" && "is-sticky-right",
    side === "left" && i === layout.lastLeft && "is-sticky-last",
    side === "right" && i === layout.firstRight && "is-sticky-first-right",
    c.flex && "is-flex",
    c.align && `is-align-${c.align}`
  );
};

const stickyInset = (i: number, layout: StickyLayout): CSSProperties => ({
  left: layout.lefts[i],
  right: layout.rights[i]
});

/** Clase de la celda de acciones: sin sombra propia cuando hay fijas a la derecha pegadas a ella. */
const actColClass = (layout: StickyLayout) => `kapi-actcol${layout.firstRight >= 0 ? " is-joined" : ""}`;

const renderCell = <T,>(
  c: KapiTableColumn<T>,
  r: T,
  text: KapiTableLabels,
  onCopy: ((value: unknown) => void) | undefined
): ReactNode => {
  const content = c.render ? c.render(r) : (readCell(r, c.key) as ReactNode);
  if (!c.copyable) return content;
  const value = c.copyValue ? c.copyValue(r) : readCell(r, c.key);
  return (
    <span className="kapi-cell">
      <span className="kapi-cell__v">{content}</span>
      <button
        type="button"
        className="kapi-cell__copy"
        aria-label={text.copy}
        onClick={(e) => {
          e.stopPropagation();
          copyToClipboard(value, onCopy);
        }}
      >
        <Copy size={13} strokeWidth={2} />
      </button>
    </span>
  );
};

const sortIcon = (state: "asc" | "desc" | "none") =>
  state === "asc" ? (
    <ChevronUp size={13} strokeWidth={2.4} />
  ) : state === "desc" ? (
    <ChevronDown size={13} strokeWidth={2.4} />
  ) : (
    <ChevronsUpDown size={13} strokeWidth={2} />
  );

/**
 * Tabla: header y columnas sticky, selección (controlada o interna), ordenamiento
 * por header, columna de acciones fija, copiar por celda, virtualización de altura fija,
 * drag-scroll con click derecho y menú contextual con doble click derecho.
 */
export function KapiTable<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>>({
  columns,
  rows,
  keyField = "id" as K,
  maxHeight = "58vh",
  fill = false,
  bulkActionsPlacement = "bottom",
  className,
  style,
  id,
  labels,
  actions,
  rowMenu,
  contextMenu,
  onCopy,
  selectable = false,
  rowSelect = false,
  rowLabel,
  selectedIds,
  onSelectedIdsChange,
  bulkActions,
  rangeSelect = true,
  selectionPresets,
  virtual = false,
  rowHeight = 46,
  sort,
  defaultSort = null,
  onSortChange,
  manualSort = false,
  pagination,
  dataset,
  loading = false,
  loadingRows = DEFAULT_LOADING_ROWS,
  card = false,
  emptyMessage,
  loadingMessage,
  isRowSelectable,
  renderSubComponent,
  expandedIds,
  onExpandedIdsChange,
  density = "default",
  rowHover = false,
  columnToggle = false,
  columnVisibility,
  defaultColumnVisibility,
  onColumnVisibilityChange,
  columnPinning = false,
  pinnedColumns,
  defaultPinnedColumns,
  onPinnedColumnsChange,
  headerMenu = false,
  resizableColumns = false,
  columnWidths,
  defaultColumnWidths,
  onColumnWidthsChange,
  filterable = false,
  filter,
  defaultFilter = EMPTY_FILTER,
  onFilterChange,
  manualFilter = false,
  filterDebounce = 300,
  exportCsv,
  toolbar,
  toolbarActions,
  onRefresh,
  mobileCards = false
}: KapiTableProps<T, K>) {
  type Id = T[K];
  const text = useLabels("table", DEFAULT_TABLE_LABELS, labels);
  const emptyContent = emptyMessage === undefined ? text.empty : emptyMessage;
  const loadingContent = loadingMessage === undefined ? text.loading : loadingMessage;
  const locale = useKapiLocale();

  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [rowMenuState, setRowMenuState] = useState<{
    x: number;
    y: number;
    items: KapiMenuItem[];
  } | null>(null);
  /* Scroll de la tabla virtual: sólo se guarda cuando cambia el rango visible (ver nextScrollWindow). */
  const [scrollWin, setScrollWin] = useState<ScrollWindow>({ scrollTop: 0, viewHeight: DEFAULT_VIEW_HEIGHT });
  const [headMenu, setHeadMenu] = useState<{ x: number; y: number; key: string } | null>(null);
  const ref = useDragScroll({
    onMenu: contextMenu || onRefresh ? (x, y) => setMenu({ x, y }) : undefined,
    zoneMenu: headerMenu
      ? {
          selector: "thead th[data-col]",
          onMenu: (th, x, y) => {
            const key = th.getAttribute("data-col");
            if (key === null) return;
            // La tecla de menú no trae coordenadas: se abre bajo el encabezado.
            if (x === 0 && y === 0) {
              const r = th.getBoundingClientRect();
              setHeadMenu({ x: r.left, y: r.bottom, key });
            } else setHeadMenu({ x, y, key });
          }
        }
      : undefined
  });

  /* ---- selección: controlada si llega `selectedIds`, interna si no ---- */
  const selectionControlled = selectedIds !== undefined;
  const [innerSel, setInnerSel] = useState<ReadonlySet<Id>>(() => new Set());
  const sel = useMemo<ReadonlySet<Id>>(
    () => (selectionControlled ? new Set(selectedIds) : innerSel),
    [selectionControlled, selectedIds, innerSel]
  );
  const commitSelection = (next: Set<Id>) => {
    if (!selectionControlled) setInnerSel(next);
    onSelectedIdsChange?.([...next]);
  };

  const clearSelection = () => commitSelection(new Set());
  const selectedList = [...sel];

  /* Ancla del rango: última fila alternada sin Shift. */
  const rowRange = useRangeSelect<Id>();
  /* Acciones async de la barra (`toolbarActions`, `onRefresh`): ocupadas mientras corren. */
  const tasks = useAsyncTasks();

  /* ---- orden: controlado si llega `sort`, interno si no ---- */
  const sortControlled = sort !== undefined;
  const [innerSort, setInnerSort] = useState<KapiTableSortState | null>(defaultSort);
  const activeSort = sortControlled ? sort : innerSort;
  const commitSort = (next: KapiTableSortState | null) => {
    if (!sortControlled) setInnerSort(next);
    onSortChange?.(next);
  };
  const changeSort = (key: string) => commitSort(nextSortState(activeSort, key));

  /* ---- expansión: controlada si llega `expandedIds`, interna si no ---- */
  const expandable = Boolean(renderSubComponent) && !virtual;
  const expandedControlled = expandedIds !== undefined;
  const [innerExpanded, setInnerExpanded] = useState<ReadonlySet<Id>>(() => new Set());
  const expanded = useMemo<ReadonlySet<Id>>(
    () => (expandedControlled ? new Set(expandedIds) : innerExpanded),
    [expandedControlled, expandedIds, innerExpanded]
  );
  const toggleExpanded = (id: Id) => {
    const next = toggleId(expanded, id);
    if (!expandedControlled) setInnerExpanded(next);
    onExpandedIdsChange?.([...next]);
  };

  /* ---- visibilidad de columnas: controlada si llega `columnVisibility`, interna si no ---- */
  const visibilityControlled = columnVisibility !== undefined;
  const [innerVisibility, setInnerVisibility] = useState<KapiTableColumnVisibility>(
    defaultColumnVisibility ?? {}
  );
  const visibility = visibilityControlled ? columnVisibility : innerVisibility;
  const commitVisibility = (next: KapiTableColumnVisibility) => {
    if (!visibilityControlled) setInnerVisibility(next);
    onColumnVisibilityChange?.(next);
  };
  const toggleColumn = (key: string) => commitVisibility(toggleColumnVisibility(visibility, key));
  /** Lo que devuelve la lista "Mostrar": las ocultables marcadas se ven, las demás se ocultan. */
  const commitShownColumns = (shown: string[]) => {
    const on = new Set(shown);
    const next = { ...visibility };
    columns.forEach((c) => {
      if (c.hideable !== false) next[c.key] = on.has(c.key);
    });
    commitVisibility(next);
  };

  /* ---- panel "Columnas": buscador común a las listas, foco al abrir y al cerrar ---- */
  const [toggleOpen, setToggleOpen] = useState(false);
  const [columnsQuery, setColumnsQuery] = useState("");
  const columnsButtonRef = useRef<HTMLButtonElement>(null);
  const columnsPanelRef = useRef<HTMLDivElement>(null);
  const closeColumnsPanel = (returnFocus: boolean) => {
    setToggleOpen(false);
    setColumnsQuery("");
    if (returnFocus) columnsButtonRef.current?.focus();
  };
  /* Apila hasta tres listas: abre hacia el lado con más lugar (en el celular el botón suele quedar abajo)
     y recorta el alto a ese lugar para no salirse de la ventana. */
  const [columnsPlace, setColumnsPlace] = useState({ up: false, maxHeight: 560 });
  const openColumnsPanel = () => {
    const r = columnsButtonRef.current?.getBoundingClientRect();
    if (r) setColumnsPlace(columnsPanelPlace(r, placementViewport().height));
    setToggleOpen(true);
  };
  useEffect(() => {
    if (toggleOpen) columnsPanelRef.current?.querySelector<HTMLElement>('input, [role="listbox"]')?.focus();
  }, [toggleOpen]);

  /* ---- anchos de columnas: controlados si llega `columnWidths`, internos si no ---- */
  const widthsControlled = columnWidths !== undefined;
  const [innerWidths, setInnerWidths] = useState<KapiTableColumnWidths>(defaultColumnWidths ?? {});
  const widths = widthsControlled ? columnWidths : innerWidths;
  const commitWidths = (next: KapiTableColumnWidths) => {
    if (!widthsControlled) setInnerWidths(next);
    onColumnWidthsChange?.(next);
  };
  const drag = useRef<ResizeDrag | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  /* ---- columnas fijadas: controladas si llega `pinnedColumns`, internas si no (arrancan con las `sticky`) ---- */
  // Sin ninguna prop de fijado la tabla no reordena: una `sticky` queda donde la puso el consumidor, como siempre.
  const pinningActive = columnPinning || pinnedColumns !== undefined || defaultPinnedColumns !== undefined;
  const pinnedControlled = pinnedColumns !== undefined;
  const [innerPinned, setInnerPinned] = useState<KapiTableColumnPinning>(
    () => defaultPinnedColumns ?? stickyKeysOf(columns)
  );
  const pinned = pinnedControlled ? pinnedColumns : innerPinned;
  const commitPinned = (next: KapiTableColumnPinning) => {
    if (!pinnedControlled) setInnerPinned(next);
    onPinnedColumnsChange?.(next);
  };
  const changePin = (key: string, side: KapiTableStickySide | null) =>
    commitPinned(setColumnPin(pinned, key, side));
  const orderedColumns = useMemo(
    () => (pinningActive ? pinColumns(columns, pinned) : columns),
    [pinningActive, columns, pinned]
  );

  const visibleColumns = useMemo(
    () => visibleColumnsOf(orderedColumns, visibility),
    [orderedColumns, visibility]
  );

  /* ---- filtro de la tabla: controlado si llega `filter`, interno si no ---- */
  const filterControlled = filter !== undefined;
  const [innerFilter, setInnerFilter] = useState<KapiTableFilterState>(defaultFilter);
  const activeFilter = filterControlled ? filter : innerFilter;
  const commitFilter = (next: KapiTableFilterState) => {
    if (!filterControlled) setInnerFilter(next);
    onFilterChange?.(next);
  };
  const filteredRows = useMemo<ReadonlyArray<T>>(() => {
    if (manualFilter) return rows;
    const searchIn = filterSearchColumns(visibleColumns, activeFilter.column);
    return filterRows(
      rows,
      (r) => searchIn.map((c) => (c.filterValue ? c.filterValue(r) : readCell(r, c.key))),
      activeFilter.text
    );
  }, [rows, visibleColumns, activeFilter, manualFilter]);

  const sortedRows = useMemo<ReadonlyArray<T>>(
    () => (manualSort ? filteredRows : sortRowsByColumn(filteredRows, columns, activeSort, locale)),
    [filteredRows, columns, activeSort, manualSort, locale]
  );

  /* ---- columnas sticky ---- */
  const hasPresets = selectable && selectionPresets !== undefined && selectionPresets.length > 0;
  const selectColWidth = hasPresets ? CHECKBOX_PRESETS_COL_WIDTH : CHECKBOX_COL_WIDTH;
  const lefts = useMemo(
    () =>
      computeStickyOffsets(
        visibleColumns.map((c) => ({ sticky: c.sticky, width: effectiveColumnWidth(c, widths) })),
        (selectable ? selectColWidth : 0) + (expandable ? EXPANDER_COL_WIDTH : 0)
      ),
    [visibleColumns, widths, selectable, selectColWidth, expandable]
  );
  const hideableColumns = columns.filter((c) => c.hideable !== false);
  /* Más de 6 columnas: el panel suma un buscador común a sus listas. */
  const columnsSearchable = columns.length > 6;
  const columnChecklistItem = (c: KapiTableColumn<T>): KapiChecklistItem => ({
    id: c.key,
    label: c.label,
    text: csvHeaderOf(c)
  });
  const hasActions = Boolean(actions || rowMenu);
  /* Fijas a la derecha: se apilan desde el borde empezando después de Acciones, cuyo ancho depende
     de sus botones y no está declarado, así que se mide (solo si hace falta). */
  const hasRightPins = useMemo(
    () => visibleColumns.some((c) => stickySideOf(c.sticky) === "right"),
    [visibleColumns]
  );
  const actHeadRef = useRef<HTMLTableCellElement>(null);
  const [actionsWidth, setActionsWidth] = useState(0);
  useLayoutEffect(() => {
    const th = actHeadRef.current;
    if (!th || !hasRightPins) return undefined;
    const read = () => {
      const w = th.getBoundingClientRect().width;
      setActionsWidth((prev) => (prev === w ? prev : w));
    };
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(th);
    return () => ro.disconnect();
  }, [hasRightPins, hasActions]);
  const rightEnd = hasActions ? actionsWidth : 0;
  const rights = useMemo(
    () =>
      computeStickyRightOffsets(
        visibleColumns.map((c) => ({ sticky: c.sticky, width: effectiveColumnWidth(c, widths) })),
        rightEnd
      ),
    [visibleColumns, widths, rightEnd]
  );
  const stickyLayout = useMemo<StickyLayout>(
    () => ({
      lefts,
      rights,
      lastLeft: lastStickyIndex(visibleColumns),
      firstRight: firstRightStickyIndex(visibleColumns)
    }),
    [lefts, rights, visibleColumns]
  );
  /** El botón "Columnas" aparece si hay columnas para ocultar o si se pueden fijar. */
  const columnMenu = (columnToggle && hideableColumns.length > 0) || columnPinning;
  /** Ítems del menú del encabezado abierto: se arman solo al abrirlo, nada por fila ni por render. */
  const headMenuColumn = headMenu ? visibleColumns.find((c) => c.key === headMenu.key) : undefined;
  const headMenuItems = ((): KapiMenuItem[] => {
    if (!headMenuColumn) return [];
    const key = headMenuColumn.key;
    const groups = headerMenuActions(headMenuColumn, {
      sort: activeSort,
      pinned,
      canPin: columnPinning,
      canHide: columnToggle,
      visibleCount: visibleColumns.length
    });
    const item = (action: KapiTableHeaderAction): KapiMenuItem => {
      switch (action) {
        case "sort-asc":
          return { label: text.sortAsc, onClick: () => commitSort({ key, direction: "asc" }) };
        case "sort-desc":
          return { label: text.sortDesc, onClick: () => commitSort({ key, direction: "desc" }) };
        case "sort-clear":
          return { label: text.sortClear, onClick: () => commitSort(null) };
        case "pin-left":
          return { label: text.pinColumns, onClick: () => changePin(key, "left") };
        case "pin-right":
          return { label: text.pinColumnsRight, onClick: () => changePin(key, "right") };
        case "unpin":
          return { label: text.unpinColumn, onClick: () => changePin(key, null) };
        case "hide":
          return { label: text.hideColumn, onClick: () => toggleColumn(key) };
      }
    };
    return groups.flatMap((g, i) => [...(i > 0 ? [{ sep: true } as const] : []), ...g.map(item)]);
  })();
  const colSpan = visibleColumns.length + (selectable ? 1 : 0) + (hasActions ? 1 : 0) + (expandable ? 1 : 0);

  /* ids seleccionables: "seleccionar todo" sólo afecta a estas filas */
  const selectableRows = useMemo(
    () => sortedRows.filter((r) => (isRowSelectable ? isRowSelectable(r) : true)),
    [sortedRows, isRowSelectable]
  );
  const allIds = useMemo(() => selectableRows.map((r) => r[keyField]), [selectableRows, keyField]);
  /* Ids que cumple cada condición, memoizados aparte de los ítems del menú: el barrido de filas no
     depende de la selección, y acá dentro se recalcularía en cada clic de fila (filas × condiciones). */
  const presetMatches = useMemo(
    () =>
      hasPresets && selectionPresets
        ? selectionPresets.map((preset) => ({
            preset,
            /* Sólo las condiciones locales barren filas; en una remota el número y el clic son del consumidor. */
            matching:
              preset.match !== undefined ? selectableRows.filter(preset.match).map((r) => r[keyField]) : []
          }))
        : [],
    [hasPresets, selectionPresets, selectableRows, keyField]
  );
  /* `pending` se ve en el slot `icon` del ítem (un Loader2 con `kapi-table-spin`, el mismo giro de la
     tabla, ya exento del gate de movimiento) en vez de sumar una prop al menú; el texto sólo para
     lectores sale de `labels.loading`. El ítem queda `disabled`: eso lo anuncia `aria-disabled`. */
  const presetItems: KapiMenuItem[] = presetMatches.map(({ preset, matching }) => {
    const count = preset.onSelect !== undefined ? preset.count : matching.length;
    const pending = preset.pending === true;
    const icon = pending ? (
      <>
        <Loader2 size={14} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />
        <span className="kapi-sr-only">{text.loading}</span>
      </>
    ) : (
      preset.icon
    );
    return {
      /* Pendiente va SIN contador: el único momento en que `pending` se puede ver es con el menú
         abierto y el número todavía en camino, así que mostrar un `(N)` ahí sería mostrar un número
         que no es. Clickear un ítem cierra el menú, así que el estado «resolviendo tras el clic» no
         se ve nunca: medido, el ítem ya no está en el DOM. */
      label: pending ? preset.label : `${preset.label} (${formatCount(count, locale)})`,
      ...(icon !== undefined && { icon }),
      disabled: pending || count === 0,
      onClick: preset.onSelect ?? (() => commitSelection(selectOnlyWithin(sel, allIds, matching)))
    };
  });
  const headerState = selectionState(allIds, sel);
  const datasetNotice =
    dataset !== undefined && selectable
      ? datasetNoticeState({
          headerState,
          shown: allIds.length,
          total: dataset.total,
          selected: dataset.selected === true
        })
      : "none";

  /** Alterna una fila; con Shift y un ancla válida aplica el mismo estado a todo el tramo. */
  const activateRow = (id: Id, shift: boolean) => {
    commitSelection(rowRange.toggle({ selected: sel, ids: allIds, target: id, shift: rangeSelect && shift }));
  };

  /* ---- virtualización ---- */
  const { start, end, padTop, padBottom } = virtual
    ? computeVisibleRange({ total: sortedRows.length, rowHeight, ...scrollWin })
    : { start: 0, end: sortedRows.length, padTop: 0, padBottom: 0 };
  const slice = sortedRows.slice(start, end);
  // Posición absoluta de la fila (para "Seleccionar fila N"): con paginación, suma las páginas previas.
  const pageOffset = pagination ? Math.max(0, pagination.page - 1) * pagination.pageSize : 0;

  const rangeInput = useRef({ total: sortedRows.length, rowHeight });
  rangeInput.current = { total: sortedRows.length, rowHeight };
  const commitScroll = useCallback((el: HTMLElement) => {
    const next = { scrollTop: el.scrollTop, viewHeight: el.clientHeight || DEFAULT_VIEW_HEIGHT };
    setScrollWin((prev) => nextScrollWindow(prev, next, rangeInput.current));
  }, []);

  /*
   * ¿Queda tabla fuera de cuadro a la derecha?
   *
   * `.kapi-tablewrap` scrollea en horizontal cuando las columnas no entran, y hasta acá no había
   * NINGUNA señal de que eso pasara: el gate de celular mide que el DOCUMENTO no desborde, y un
   * contenedor con `overflow-x: auto` se traga el desborde por dentro, así que pasa en verde con
   * media tabla invisible. Medido a 390px en `pantallas/portal`: cuatro filas terminaban cortadas
   * a cuchillo en el píxel exacto del borde, con el último glifo partido al medio y sin puntos
   * suspensivos. No hay forma de distinguir «Certificado de residencia» de «…de estudios».
   *
   * La sombra de columna fija (`is-sticky-last`) no sirve para esto: marca el límite entre lo
   * congelado y lo que scrollea, no el final del contenido, y está del lado izquierdo.
   */
  const [cortaDerecha, setCortaDerecha] = useState(false);
  /** ¿Hay contenido scrolleado por debajo de las fijas de la izquierda? Prende su sombra. */
  const [cortaIzquierda, setCortaIzquierda] = useState(false);
  const medirBordes = useCallback((el: HTMLElement) => {
    /*
     * El máximo real se mide contra la caja CON la barra de scroll, no contra `clientWidth`.
     *
     * `clientWidth` descuenta la barra vertical; el máximo de `scrollLeft` que el navegador
     * permite, no. Medido en `pantallas/portal` a 390px: `scrollWidth` 1151, `clientWidth` 356 y
     * tope real de `scrollLeft` 785, o sea 1151 menos 366 —los 356 más los 10 de la barra—.
     * Usando `clientWidth` la cuenta daba 795 y la condición quedaba SIEMPRE verdadera: el
     * desvanecido no se apagaba nunca ni llegando al final, prometiendo contenido que no existe.
     * Que es justo la mentira que esto vino a sacar.
     *
     * 1px de tolerancia: los anchos de columna son fraccionarios y `scrollWidth` redondea para
     * arriba, así que una tabla que entra justo puede declarar un píxel de desborde que no hay.
     */
    const tope = el.scrollWidth - el.getBoundingClientRect().width;
    setCortaDerecha(el.scrollLeft < tope - 1);
    setCortaIzquierda(el.scrollLeft > 1);
  }, []);

  const measure = useCallback(() => {
    const el = ref.current;
    if (el) commitScroll(el);
  }, [ref, commitScroll]);

  useLayoutEffect(() => {
    if (virtual) measure();
  }, [virtual, maxHeight, rowHeight, measure]);

  /* El desborde horizontal cambia sin que nadie scrollee: al achicar la ventana, al mostrar u
     ocultar una columna desde el menú, o al montar. Por eso va con su propio observador y no
     colgado del de la virtualización, que sólo existe cuando `virtual`. */
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    medirBordes(el);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => medirBordes(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, medirBordes, visibleColumns]);

  useEffect(() => {
    const el = ref.current;
    if (!virtual || !el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [virtual, ref, measure]);

  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    if (virtual) commitScroll(e.currentTarget);
    // Fuera del `if`: el desborde horizontal no tiene nada que ver con la virtualización, que es
    // vertical. Una tabla corta y ancha scrollea de costado igual.
    medirBordes(e.currentTarget);
  };

  /* Al cambiar el filtro se vuelve arriba: el resultado nuevo empieza en la primera fila. */
  const firstQuery = useRef(true);
  useEffect(() => {
    if (firstQuery.current) {
      firstQuery.current = false;
      return;
    }
    const el = ref.current;
    if (el && el.scrollTop > 0) el.scrollTop = 0;
  }, [activeFilter.text, activeFilter.column, ref]);

  /* ---- exportar CSV: filas filtradas y ordenadas (o `rows` de las opciones), columnas visibles ---- */
  const csvOptions: KapiTableCsvOptions<T> = typeof exportCsv === "object" ? exportCsv : {};
  const downloadCsv = () => {
    const header = visibleColumns.map(csvHeaderOf);
    const source = csvOptions.rows;
    const csvRows = source === undefined ? sortedRows : typeof source === "function" ? source() : source;
    const body = csvRows.map((r) =>
      visibleColumns.map((c) =>
        c.csvValue ? c.csvValue(r) : c.copyValue ? c.copyValue(r) : readCell(r, c.key)
      )
    );
    /* BOM: Excel abre el UTF-8 con acentos bien. */
    downloadBlob(
      new Blob([`\uFEFF${buildCsv(header, body, csvOptions.separator)}`], { type: "text/csv;charset=utf-8" }),
      csvFileName(csvOptions.fileName)
    );
  };
  const cards = mobileCards && !virtual;

  const openRowMenu = (e: MouseEvent<HTMLButtonElement>, row: T) => {
    if (!rowMenu) return;
    const b = e.currentTarget.getBoundingClientRect();
    setRowMenuState({ x: b.right, y: b.bottom + 4, items: rowMenu(row) });
  };

  /* Handlers estables para las filas memoizadas: delegan en la versión del último render. */
  const latestRowHandlers = useRef({ activateRow, toggleExpanded, openRowMenu });
  latestRowHandlers.current = { activateRow, toggleExpanded, openRowMenu };
  const rowHandlers = useMemo<RowHandlers<T, Id>>(
    () => ({
      activate: (id, shift) => latestRowHandlers.current.activateRow(id, shift),
      toggleExpanded: (id) => latestRowHandlers.current.toggleExpanded(id),
      openMenu: (e, row) => latestRowHandlers.current.openRowMenu(e, row)
    }),
    []
  );

  const headerContent = (c: KapiTableColumn<T>): ReactNode => {
    if (!c.sortable) return c.label;
    const dir = activeSort?.key === c.key ? activeSort.direction : "none";
    return (
      <button
        type="button"
        className={`kapi-thsort${dir !== "none" ? " is-active" : ""}`}
        onClick={() => changeSort(c.key)}
        title={typeof c.label === "string" ? `${text.sortBy} ${c.label}` : undefined}
      >
        <span>{c.label}</span>
        {sortIcon(dir)}
      </button>
    );
  };

  const ariaSort = (c: KapiTableColumn<T>): "ascending" | "descending" | "none" | undefined => {
    if (!c.sortable) return undefined;
    if (activeSort?.key !== c.key) return "none";
    return activeSort.direction === "asc" ? "ascending" : "descending";
  };

  /* ---- redimensionado ---- */
  const isResizable = (c: KapiTableColumn<T>) => c.resizable ?? resizableColumns;
  const minOf = (c: KapiTableColumn<T>) => c.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;

  /*
   * `aria-valuenow` del separador es obligatorio (es un splitter enfocable), pero una columna sin
   * ancho explícito no tiene valor hasta que el navegador la reparte. Se mide del `th` después de
   * pintar y se refresca al enfocar el tirador, que es justo cuando un lector lo va a leer.
   * Sólo alimenta el valor accesible: el ancho real lo sigue decidiendo el layout de la tabla.
   */
  const [measuredWidths, setMeasuredWidths] = useState<Record<string, number>>({});
  /**
   * Valor que publica `aria-valuenow`, en este orden: el ancho confirmado por un redimensionado
   * (`widths`), el declarado en la columna (`c.width`), el medido del `th`, y —si no hay ninguno—
   * el MÍNIMO de la columna.
   *
   * Ese último caso NO es el ancho actual: es relleno para que el separador siga siendo ARIA válida
   * (un splitter enfocable sin `aria-valuenow` no lo es). Normalmente dura hasta el primer
   * `useLayoutEffect`, pero `measureColumns` descarta cualquier medición de ancho 0, así que una
   * tabla montada dentro de un contenedor oculto o colapsado sigue publicando el mínimo hasta que
   * algo vuelva a medir: un cambio de columnas o de anchos, o el foco en el tirador.
   */
  const announcedWidth = (c: KapiTableColumn<T>): number =>
    clampColumnWidth(widths[c.key] ?? c.width ?? measuredWidths[c.key] ?? minOf(c), minOf(c));
  const measureColumns = useCallback(() => {
    const table = tableRef.current;
    if (!table) return;
    const next: Record<string, number> = {};
    /* Sólo la cabecera propia: una tabla anidada por `renderSubComponent` vive dentro de un
       `td` y aportaría tiradores con `data-col` que chocan con los de esta. */
    for (const handle of table.querySelectorAll<HTMLElement>(":scope > thead .kapi-colresize[data-col]")) {
      const key = handle.dataset.col;
      const width = handle.parentElement?.getBoundingClientRect().width;
      if (key && width) next[key] = Math.round(width);
    }
    /* El efecto corre cada vez que cambian las columnas o los anchos y siempre arma un objeto
       nuevo; sin comparar su contenido, cada corrida publicaría una referencia distinta y
       re-renderizaría la tabla entera para el mismo valor. */
    setMeasuredWidths((prev) => {
      const keys = Object.keys(next);
      const same = keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === next[k]);
      return same ? prev : next;
    });
  }, []);
  useLayoutEffect(measureColumns, [measureColumns, visibleColumns, widths]);

  /*
   * Arrastre: el ancho borrador se pinta directo en el DOM (celdas de la columna + `left` de las
   * sticky) a lo sumo una vez por frame, sin re-renderizar filas. El estado `widths` y
   * `onColumnWidthsChange` se confirman una sola vez al soltar; al cancelar se restaura el estilo.
   */
  const resizeCtx = useRef({ visibleColumns, widths, lefts, rights, offset: 0, rightEnd: 0 });
  resizeCtx.current = {
    visibleColumns,
    widths,
    lefts,
    rights,
    offset: (selectable ? selectColWidth : 0) + (expandable ? EXPANDER_COL_WIDTH : 0),
    rightEnd
  };
  /** Estilo inline original (el que puso React) de cada celda tocada durante el arrastre. */
  const draftTouched = useRef(new Map<HTMLElement, string>());
  /** `left` pintado por columna durante el arrastre en curso. */
  const draftPaintedLefts = useRef(new Map<string, number | undefined>());
  /** `right` pintado por columna durante el arrastre en curso. */
  const draftPaintedRights = useRef(new Map<string, number | undefined>());
  const [paintDraft] = useState(() =>
    rafThrottle((d: ResizeDrag) => {
      const table = tableRef.current;
      if (!table) return;
      const ctx = resizeCtx.current;
      const draftLefts = draftStickyLefts(ctx.visibleColumns, ctx.widths, d.key, d.width, ctx.offset);
      const draftRights = draftStickyRights(ctx.visibleColumns, ctx.widths, d.key, d.width, ctx.rightEnd);
      ctx.visibleColumns.forEach((c, i) => {
        const isTarget = c.key === d.key;
        const moveLeft = needsDraftLeftPaint(
          draftLefts[i],
          ctx.lefts[i],
          draftPaintedLefts.current.get(c.key)
        );
        const moveRight = needsDraftLeftPaint(
          draftRights[i],
          ctx.rights[i],
          draftPaintedRights.current.get(c.key)
        );
        if (!isTarget && !moveLeft && !moveRight) return;
        draftPaintedLefts.current.set(c.key, draftLefts[i]);
        draftPaintedRights.current.set(c.key, draftRights[i]);
        const sel = `[data-col="${cssEscape(c.key)}"]`;
        table
          .querySelectorAll<HTMLElement>(`:scope > thead > tr > ${sel}, :scope > tbody > tr > ${sel}`)
          .forEach((cell) => {
            if (!draftTouched.current.has(cell)) draftTouched.current.set(cell, cell.style.cssText);
            if (isTarget) {
              const px = `${d.width}px`;
              cell.style.width = px;
              cell.style.minWidth = px;
              cell.style.maxWidth = px;
            }
            const left = draftLefts[i];
            if (left !== undefined) cell.style.left = `${left}px`;
            const right = draftRights[i];
            if (right !== undefined) cell.style.right = `${right}px`;
          });
      });
    })
  );
  /** Devuelve a cada celda tocada el estilo de React (antes de confirmar o al cancelar). */
  const clearDraft = () => {
    paintDraft.cancel();
    draftTouched.current.forEach((css, cell) => {
      cell.style.cssText = css;
    });
    draftTouched.current.clear();
    draftPaintedLefts.current.clear();
    draftPaintedRights.current.clear();
  };
  useEffect(() => () => paintDraft.cancel(), [paintDraft]);

  const startResize = (e: PointerEvent<HTMLDivElement>, c: KapiTableColumn<T>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const th = e.currentTarget.parentElement;
    const startWidth = th ? th.getBoundingClientRect().width : (c.width ?? 120);
    drag.current = startResizeDrag(c.key, e.clientX, startWidth, minOf(c));
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveResize = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const next = moveResizeDrag(d, e.clientX);
    if (!next) return;
    drag.current = next;
    paintDraft(next);
  };

  const endResize = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d) return;
    clearDraft();
    const final = e.type === "pointercancel" ? d : (moveResizeDrag(d, e.clientX) ?? d);
    const next = endResizeDrag(final, widths, e.type === "pointercancel" ? "cancel" : "commit");
    if (next) commitWidths(next);
  };

  const keyResize = (e: KeyboardEvent<HTMLDivElement>, c: KapiTableColumn<T>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const th = e.currentTarget.parentElement;
    const current = widths[c.key] ?? (th ? th.getBoundingClientRect().width : (c.width ?? 120));
    const delta = e.key === "ArrowRight" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP;
    commitWidths(resizeColumn(widths, c.key, current, delta, minOf(c)));
  };

  const resizeHandle = (c: KapiTableColumn<T>): ReactNode => {
    if (!isResizable(c)) return null;
    const label = typeof c.label === "string" ? ` ${c.label}` : "";
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`${text.resizeColumn}${label}`}
        aria-valuemin={minOf(c)}
        aria-valuenow={announcedWidth(c)}
        tabIndex={0}
        className="kapi-colresize"
        data-col={c.key}
        onFocus={measureColumns}
        onPointerDown={(e) => startResize(e, c)}
        onPointerMove={moveResize}
        onPointerUp={endResize}
        onPointerCancel={endResize}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => keyResize(e, c)}
      />
    );
  };

  const info = pagination ? computePagination(pagination) : null;
  const pagePropOut = pagination && info && info.page !== pagination.page ? info.page : null;
  const onPageChangeRef = useRef(pagination?.onPageChange);
  onPageChangeRef.current = pagination?.onPageChange;
  // Página fuera de rango (cambió pageSize o el filtro): avisar al padre la página efectiva.
  useEffect(() => {
    if (pagePropOut !== null) onPageChangeRef.current?.(pagePropOut);
  }, [pagePropOut]);

  const stateRow = (content: ReactNode, loading = false) => (
    <tr className="kapi-table-staterow">
      <td colSpan={colSpan} className="kapi-table-state">
        {loading && <Loader2 size={16} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />}
        <span>{content}</span>
      </td>
    </tr>
  );

  const skeletonBar = (c: KapiTableColumn<T>, i: number, row: number) => {
    const width = c.flex
      ? `${[70, 55, 80][row % 3]}%`
      : Math.max(
          32,
          Math.min(SKELETON_WIDTHS[(i + row) % SKELETON_WIDTHS.length] ?? 72, (c.width ?? 120) - 36)
        );
    return <KapiSkeleton width={width} height={14} radius={6} />;
  };

  const skeletonRows = Array.from({ length: loadingRows }, (_, row) => (
    <tr key={`sk-${row}`} className="kapi-table-skrow" aria-hidden>
      {selectable && (
        <td className="is-sticky kapi-cbcol" style={{ left: 0 }}>
          <KapiSkeleton width={16} height={16} radius={5} />
        </td>
      )}
      {expandable && <td className="kapi-expandcol" />}
      {visibleColumns.map((c, i) => (
        <td
          key={c.key}
          data-col={c.key}
          className={cellClass(c, i, stickyLayout)}
          style={{ ...stickyInset(i, stickyLayout), ...columnBoxStyle(c, "td", widths) }}
        >
          {skeletonBar(c, i, row)}
        </td>
      ))}
      {hasActions && (
        <td className={actColClass(stickyLayout)}>
          <KapiSkeleton width={28} height={14} radius={6} style={{ marginLeft: "auto" }} />
        </td>
      )}
    </tr>
  ));

  const bulkBar =
    selectable && bulkActions && selectedList.length > 0 ? (
      <KapiBulkBar count={selectedList.length} onClear={clearSelection} placement={bulkActionsPlacement}>
        {bulkActions({ ids: selectedList, clear: clearSelection })}
      </KapiBulkBar>
    ) : null;

  /* `null`, `undefined` y los booleanos no dibujan nada en React, así que tampoco abren la zona de
     herramientas: `toolbar={puedeEditar ? <KapiButton/> : null}` es la forma idiomática de no pasar
     contenido, y con un chequeo contra `undefined` dejaría un contenedor vacío con su padding encima
     de la tabla. Misma convención que `emptyMessage` y `loadingMessage`. */
  /* ---- barra: contexto visible, acciones async y recargar ---- */
  /** Lo que la persona ve ahora; se arma al disparar (y al dibujar `toolbar` como función). */
  const tableContext = (): KapiTableContext<T, K> => ({
    columns: [...visibleColumns],
    hiddenColumns: columns.filter((c) => visibility[c.key] === false).map((c) => c.key),
    columnWidths: { ...widths },
    pinnedColumns: { left: [...pinned.left], right: [...pinned.right] },
    sort: activeSort ?? null,
    filter: activeFilter,
    selectedIds: selectedList,
    rows: [...sortedRows],
    pagination: pagination
      ? { page: pagination.page, pageSize: pagination.pageSize, total: pagination.total }
      : null
  });
  const runAction = (key: string, handler: KapiTableActionHandler<T, K>) =>
    tasks.run(key, (signal) => handler(tableContext(), { signal }));
  const refreshing = tasks.isPending(REFRESH_TASK);
  const refresh = () => {
    if (onRefresh) runAction(REFRESH_TASK, onRefresh);
  };
  const tableMenuItems: KapiMenuItem[] = [
    ...(contextMenu ?? []),
    ...(onRefresh
      ? [
          ...(contextMenu && contextMenu.length > 0 ? [{ sep: true } as const] : []),
          { label: text.refresh, icon: <RefreshCw size={16} />, disabled: refreshing, onClick: refresh }
        ]
      : [])
  ];

  const toolbarContent = typeof toolbar === "function" ? toolbar(tableContext()) : toolbar;
  const hasToolbar =
    toolbarContent !== undefined && toolbarContent !== null && typeof toolbarContent !== "boolean";
  const hasToolbarActions = (toolbarActions?.length ?? 0) > 0;

  return (
    <div
      id={id}
      style={style}
      className={joinClasses(
        "kapi-table-shell",
        card && "kapi-table-shell--card",
        fill && "kapi-table-shell--fill",
        cards && "kapi-table-shell--cards",
        className
      )}
    >
      {bulkActionsPlacement === "top" && bulkBar}
      {(filterable || hasToolbar || hasToolbarActions || onRefresh || exportCsv || columnMenu) && (
        <div className="kapi-tabletools">
          {filterable && (
            <KapiTableFilter
              value={activeFilter}
              onChange={commitFilter}
              columns={visibleColumns}
              count={manualFilter ? undefined : { shown: sortedRows.length, total: rows.length }}
              debounce={manualFilter ? filterDebounce : 0}
              labels={text}
            />
          )}
          {toolbarContent}
          {toolbarActions?.map((action) => (
            <ToolbarAction
              key={action.id}
              action={action}
              busy={tasks.isPending(action.id)}
              disabled={
                typeof action.disabled === "function"
                  ? action.disabled(tableContext())
                  : action.disabled === true
              }
              onRun={(handler) => runAction(action.id, handler)}
            />
          ))}
          {onRefresh && (
            <button
              type="button"
              className="kapi-filterchip kapi-tabletools__chip--icon"
              aria-busy={refreshing || undefined}
              onClick={refresh}
            >
              {refreshing ? (
                <Loader2 size={14} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />
              ) : (
                <RefreshCw size={14} strokeWidth={2.2} />
              )}
              <span className="kapi-strong kapi-tabletools__label">{text.refresh}</span>
            </button>
          )}
          {exportCsv && (
            <button
              type="button"
              className="kapi-filterchip kapi-tabletools__chip--icon"
              onClick={downloadCsv}
            >
              <Download size={14} strokeWidth={2.2} />
              <span className="kapi-strong kapi-tabletools__label">{text.exportCsv}</span>
            </button>
          )}
          {columnMenu && (
            <div
              className="kapi-dropdown"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  closeColumnsPanel(true);
                }
              }}
            >
              <button
                ref={columnsButtonRef}
                type="button"
                className="kapi-filterchip kapi-tabletools__chip--icon"
                onClick={() => (toggleOpen ? closeColumnsPanel(false) : openColumnsPanel())}
                aria-haspopup="dialog"
                aria-expanded={toggleOpen}
              >
                <Columns3 size={14} strokeWidth={2.2} />
                <span className="kapi-strong kapi-tabletools__label">{text.columns}</span>
                <ChevronDown
                  size={14}
                  strokeWidth={2.2}
                  color="var(--kapi-muted-2)"
                  className="kapi-tabletools__chevron"
                />
              </button>
              {toggleOpen && (
                <>
                  <div className="kapi-dropdown__backdrop" onClick={() => closeColumnsPanel(false)} />
                  <div
                    ref={columnsPanelRef}
                    className={`kapi-menu kapi-dropdown__menu kapi-dropdown__menu--${columnsPlace.up ? "up" : "down"} kapi-tabletools__menu kapi-tabletools__columns`}
                    style={{ maxHeight: columnsPlace.maxHeight }}
                    role="dialog"
                    aria-label={text.columns}
                  >
                    {columnsSearchable && (
                      <KapiInput
                        type="search"
                        className="kapi-tabletools__colsearch"
                        aria-label={text.searchColumns}
                        placeholder={text.searchColumns}
                        spellCheck={false}
                        startIcon={<Search />}
                        clearable
                        value={columnsQuery}
                        onChange={(e) => setColumnsQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowDown" || e.key === "Enter") {
                            e.preventDefault();
                            columnsPanelRef.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus();
                          }
                        }}
                      />
                    )}
                    {columnToggle && (
                      <KapiChecklist
                        items={hideableColumns.map(columnChecklistItem)}
                        value={hideableColumns.filter((c) => visibility[c.key] !== false).map((c) => c.key)}
                        onChange={commitShownColumns}
                        query={columnsQuery}
                        searchable={false}
                        // Sin fijado, la lista va sin título, como el menú de siempre.
                        {...(columnPinning ? { label: text.showColumns } : { "aria-label": text.columns })}
                      />
                    )}
                    {columnPinning &&
                      (["left", "right"] as const).map((side) => (
                        <KapiChecklist
                          key={side}
                          label={side === "left" ? text.pinColumns : text.pinColumnsRight}
                          items={visibleColumnsOf(columns, visibility).map(columnChecklistItem)}
                          value={pinned[side]}
                          onChange={(keys) => commitPinned(setSidePins(pinned, side, keys))}
                          query={columnsQuery}
                          searchable={false}
                        />
                      ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {/* La región viva se monta junto con la tabla y no con el aviso, y es a propósito: un lector de
          pantalla sólo anuncia lo que CAMBIA dentro de una región que ya existía, así que una
          `role="status"` que aparece al mismo tiempo que su texto se queda muda. Vacía no tiene clase
          ni contenido, así que no ocupa nada. Es el mismo patrón del contador del filtro y de
          `KapiBulkBar`. */}
      {dataset !== undefined && selectable && (
        <div className={datasetNotice === "none" ? undefined : "kapi-table__dataset"} role="status">
          {datasetNotice === "offer" && (
            <>
              <span>{(dataset.hintLabel ?? datasetHintLabel)(allIds.length, dataset.total)}</span>
              <button type="button" className="kapi-link" onClick={dataset.onSelect}>
                {(dataset.actionLabel ?? datasetActionLabel)(dataset.total)}
              </button>
            </>
          )}
          {datasetNotice === "selected" && (
            <>
              <span>{(dataset.selectedLabel ?? datasetSelectedLabel)(dataset.total)}</span>
              {dataset.onClear && (
                <button type="button" className="kapi-link" onClick={dataset.onClear}>
                  {text.datasetClear}
                </button>
              )}
            </>
          )}
        </div>
      )}
      {/* Siempre recorta (maxHeight por defecto, o `fill`), así que es una región con scroll: sin
          tabIndex un teclado no puede recorrerla cuando las filas no tienen nada enfocable. */}
      <div
        className={tableWrapClass({ cortaDerecha, cortaIzquierda, rightEdge: hasActions || hasRightPins })}
        ref={ref}
        tabIndex={0}
        style={fill ? undefined : { maxHeight }}
        onScroll={onScroll}
      >
        <table
          ref={tableRef}
          className={`kapi-table2${virtual ? " is-virtual" : ""}${density === "card" ? " kapi-table2--card" : ""}${rowHover ? " kapi-table2--hover" : ""}`}
        >
          <thead>
            <tr>
              {selectable && (
                <th
                  className={`is-sticky kapi-cbcol${hasPresets ? " kapi-cbcol--presets" : ""}`}
                  style={{ left: 0 }}
                >
                  <label className="kapi-check kapi-check--block">
                    <input
                      type="checkbox"
                      checked={headerState === "all"}
                      ref={(el) => {
                        if (el) el.indeterminate = headerState === "some";
                      }}
                      onChange={() => commitSelection(toggleAllIds(sel, allIds))}
                      aria-label={text.selectAll}
                    />
                  </label>
                  {hasPresets && (
                    <KapiMenuButton
                      label={null}
                      aria-label={text.selectMatching}
                      variant="ghost"
                      items={presetItems}
                    />
                  )}
                </th>
              )}
              {expandable && (
                <th className="kapi-expandcol">
                  <span className="kapi-sr-only">{text.expandColumn}</span>
                </th>
              )}
              {visibleColumns.map((c, i) => (
                <th
                  key={c.key}
                  data-col={c.key}
                  className={joinClasses(cellClass(c, i, stickyLayout), c.sortable && "is-sortable")}
                  aria-sort={ariaSort(c)}
                  style={{
                    ...stickyInset(i, stickyLayout),
                    ...columnBoxStyle(c, "th", widths),
                    textAlign: c.align
                  }}
                >
                  {headerContent(c)}
                  {resizeHandle(c)}
                </th>
              ))}
              {hasActions && (
                <th ref={actHeadRef} className={actColClass(stickyLayout)}>
                  {text.actions}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading && (loadingRows > 0 ? skeletonRows : stateRow(loadingContent, true))}
            {!loading && sortedRows.length === 0 && stateRow(emptyContent)}
            {!loading && sortedRows.length > 0 && padTop > 0 && (
              <tr aria-hidden style={{ height: padTop }}>
                <td colSpan={colSpan} className="kapi-table-pad" />
              </tr>
            )}
            {!loading &&
              slice.map((r, i) => {
                const id = r[keyField];
                const canSelect = isRowSelectable ? isRowSelectable(r) : true;
                const position = pageOffset + start + i + 1;
                return (
                  <TableRow<T, Id>
                    key={id as Key}
                    row={r}
                    id={id}
                    selected={sel.has(id)}
                    selectLabel={
                      selectable ? rowSelectLabel(r, visibleColumns, position, text, rowLabel) : ""
                    }
                    open={expandable && expanded.has(id)}
                    canSelect={canSelect}
                    clickSelect={selectable && rowSelect && canSelect}
                    rangeSelect={rangeSelect}
                    selectable={selectable}
                    expandable={expandable}
                    rowHeight={virtual ? rowHeight : undefined}
                    columns={visibleColumns}
                    layout={stickyLayout}
                    widths={widths}
                    text={text}
                    onCopy={onCopy}
                    hasActions={hasActions}
                    actions={actions}
                    rowMenu={rowMenu}
                    renderSubComponent={renderSubComponent}
                    colSpan={colSpan}
                    handlers={rowHandlers}
                  />
                );
              })}
            {!loading && sortedRows.length > 0 && padBottom > 0 && (
              <tr aria-hidden style={{ height: padBottom }}>
                <td colSpan={colSpan} className="kapi-table-pad" />
              </tr>
            )}
          </tbody>
        </table>
        {menu && tableMenuItems.length > 0 && (
          <KapiContextMenu open x={menu.x} y={menu.y} items={tableMenuItems} onClose={() => setMenu(null)} />
        )}
        {headMenu && headMenuColumn && headMenuItems.length > 0 && (
          <KapiContextMenu
            open
            x={headMenu.x}
            y={headMenu.y}
            items={headMenuItems}
            aria-label={`${text.columnActions} ${typeof headMenuColumn.label === "string" ? headMenuColumn.label : headMenuColumn.key}`}
            onClose={() => setHeadMenu(null)}
          />
        )}
        {rowMenuState && (
          <KapiContextMenu
            open
            x={rowMenuState.x}
            y={rowMenuState.y}
            items={rowMenuState.items}
            onClose={() => setRowMenuState(null)}
          />
        )}
      </div>
      {bulkActionsPlacement === "bottom" && bulkBar}
      {pagination && info && (
        <KapiPaginationFooter
          as="div"
          info={info}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={pagination.onPageChange}
          pageSizeOptions={pagination.pageSizeOptions}
          onPageSizeChange={pagination.onPageSizeChange}
          showEdges={pagination.showEdges ?? true}
          labels={text}
        />
      )}
    </div>
  );
}

type RowHandlers<T, Id> = {
  activate: (id: Id, shift: boolean) => void;
  toggleExpanded: (id: Id) => void;
  openMenu: (e: MouseEvent<HTMLButtonElement>, row: T) => void;
};

type TableRowProps<T, Id> = {
  row: T;
  id: Id;
  selected: boolean;
  /** Nombre accesible del checkbox de la fila. */
  selectLabel: string;
  open: boolean;
  canSelect: boolean;
  clickSelect: boolean;
  rangeSelect: boolean;
  selectable: boolean;
  expandable: boolean;
  rowHeight: number | undefined;
  columns: ReadonlyArray<KapiTableColumn<T>>;
  layout: StickyLayout;
  widths: KapiTableColumnWidths;
  text: KapiTableLabels;
  onCopy: ((value: unknown) => void) | undefined;
  hasActions: boolean;
  actions: ((row: T) => ReactNode) | undefined;
  rowMenu: ((row: T) => KapiMenuItem[]) | undefined;
  renderSubComponent: ((row: T) => ReactNode) | undefined;
  colSpan: number;
  handlers: RowHandlers<T, Id>;
};

/**
 * Fila del body (más su subfila expandida). Memoizada: con props estables (handlers por ref, columnas
 * y labels memoizados) sólo se re-renderiza la fila cuyo dato, selección o expansión cambió, y al
 * scrollear la tabla virtual sólo se renderizan las filas que entran al rango.
 */
function TableRowImpl<T, Id>({
  row: r,
  id,
  selected,
  selectLabel,
  open,
  canSelect,
  clickSelect,
  rangeSelect,
  selectable,
  expandable,
  rowHeight,
  columns,
  layout,
  widths,
  text,
  onCopy,
  hasActions,
  actions,
  rowMenu,
  renderSubComponent,
  colSpan,
  handlers
}: TableRowProps<T, Id>) {
  const onRowClick = clickSelect
    ? (e: MouseEvent<HTMLTableRowElement>) => {
        if (!(e.target as Element).closest(INTERACTIVE)) handlers.activate(id, e.shiftKey);
      }
    : undefined;
  /* evita que Shift+clic seleccione texto de la página */
  const onRowMouseDown = clickSelect
    ? (e: MouseEvent<HTMLTableRowElement>) => {
        if (rangeSelect && e.shiftKey) e.preventDefault();
      }
    : undefined;
  return (
    <>
      <tr
        className={`${selected ? "is-selected" : ""}${clickSelect ? " is-rowsel" : ""}`}
        style={rowHeight !== undefined ? { height: rowHeight } : undefined}
        onClick={onRowClick}
        onMouseDown={onRowMouseDown}
      >
        {selectable && (
          <td className="is-sticky kapi-cbcol" style={{ left: 0 }}>
            <label className="kapi-check kapi-check--block">
              <input
                type="checkbox"
                checked={selected}
                disabled={!canSelect}
                onClick={(e) => {
                  /* el click lleva `shiftKey` (onChange no); el teclado (Espacio) no usa Shift */
                  if (canSelect) handlers.activate(id, e.shiftKey);
                }}
                onChange={() => undefined}
                aria-label={selectLabel}
              />
            </label>
          </td>
        )}
        {expandable && (
          <td className="kapi-expandcol">
            <button
              type="button"
              className="kapi-expandcol__btn"
              aria-label={text.expandRow}
              aria-expanded={open}
              onClick={() => handlers.toggleExpanded(id)}
            >
              {open ? <ChevronDown size={16} strokeWidth={2} /> : <ChevronRight size={16} strokeWidth={2} />}
            </button>
          </td>
        )}
        {columns.map((c, i) => (
          <td
            key={c.key}
            data-col={c.key}
            className={cellClass(c, i, layout)}
            style={{ ...stickyInset(i, layout), ...columnBoxStyle(c, "td", widths), textAlign: c.align }}
            data-label={
              typeof c.label === "string" || typeof c.label === "number" ? String(c.label) : undefined
            }
          >
            {renderCell(c, r, text, onCopy)}
          </td>
        ))}
        {hasActions && (
          <td className={actColClass(layout)}>
            <div className="kapi-actcol__in">
              {actions ? actions(r) : null}
              {rowMenu && (
                <button
                  type="button"
                  className="kapi-actcol__dots"
                  aria-label={text.moreActions}
                  onClick={(e) => handlers.openMenu(e, r)}
                >
                  <MoreHorizontal size={16} strokeWidth={2} />
                </button>
              )}
            </div>
          </td>
        )}
      </tr>
      {open && renderSubComponent && (
        <tr className="kapi-subrow">
          <td colSpan={colSpan}>{renderSubComponent(r)}</td>
        </tr>
      )}
    </>
  );
}

const TableRow = memo(TableRowImpl) as typeof TableRowImpl;

/** Clave del estado "ocupado" de Recargar (no choca con los ids de `toolbarActions`, que son del consumidor). */
const REFRESH_TASK = "\u0000refresh";

/** Un botón de `toolbarActions`: directo con `onAction`, desplegable con `items`. */
function ToolbarAction<T, K extends KapiTableKeyField<T>>({
  action,
  busy,
  disabled,
  onRun
}: {
  action: KapiTableAction<T, K>;
  busy: boolean;
  disabled: boolean;
  onRun: (handler: KapiTableActionHandler<T, K>) => void;
}) {
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const icon = busy ? (
    <Loader2 size={14} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />
  ) : (
    action.icon
  );
  const { items, onAction } = action;
  // Con ícono, en un contenedor angosto se ve solo el ícono (la etiqueta queda para lectores de pantalla).
  const chip = action.icon === undefined ? "kapi-filterchip" : "kapi-filterchip kapi-tabletools__chip--icon";
  if (items === undefined) {
    return (
      <button
        type="button"
        className={chip}
        disabled={disabled}
        aria-busy={busy || undefined}
        onClick={() => {
          if (onAction) onRun(onAction);
        }}
      >
        {icon}
        <span className="kapi-strong kapi-tabletools__label">{action.label}</span>
      </button>
    );
  }
  const menuItems: KapiMenuItem[] = items.map((item) =>
    "sep" in item || "header" in item
      ? item
      : {
          label: item.label,
          ...(item.icon !== undefined && { icon: item.icon }),
          ...(item.danger !== undefined && { danger: item.danger }),
          disabled: busy || item.disabled === true,
          onClick: () => onRun(item.onAction)
        }
  );
  return (
    <>
      <button
        type="button"
        className={chip}
        disabled={disabled}
        aria-busy={busy || undefined}
        aria-haspopup="menu"
        aria-expanded={menuAt !== null}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setMenuAt(menuAt ? null : { x: r.left, y: r.bottom + 4 });
        }}
      >
        {icon}
        <span className="kapi-strong kapi-tabletools__label">{action.label}</span>
        <ChevronDown
          size={14}
          strokeWidth={2.2}
          color="var(--kapi-muted-2)"
          className="kapi-tabletools__chevron"
        />
      </button>
      {menuAt && (
        <KapiContextMenu
          open
          x={menuAt.x}
          y={menuAt.y}
          items={menuItems}
          aria-label={action.label}
          onClose={() => setMenuAt(null)}
        />
      )}
    </>
  );
}
