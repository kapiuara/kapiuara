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
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Columns3,
  Copy,
  Download,
  Loader2,
  MoreHorizontal
} from "lucide-react";
import { downloadBlob } from "../../hooks/downloadLogic";
import { useDragScroll } from "../../hooks/useDragScroll";
import { rafThrottle } from "../../hooks/rafThrottle";
import {
  draftStickyLefts,
  needsDraftLeftPaint,
  endResizeDrag,
  moveResizeDrag,
  startResizeDrag,
  type ResizeDrag
} from "./tableResizeLogic";
import { KapiuaraSkeleton } from "../feedback/KapiuaraSkeleton";
import { KapiuaraBulkBar } from "../feedback/KapiuaraBulkBar";
import { KapiuaraSelect } from "../inputs/KapiuaraSelect";
import { KapiuaraTableFilter } from "./KapiuaraTableFilter";
import { useKapiuaraLocale, useLabels } from "../locale/KapiuaraLocaleProvider";
import { KapiuaraContextMenu, type KapiuaraMenuItem } from "../overlays/KapiuaraContextMenu";
import {
  CHECKBOX_COL_WIDTH,
  computePagination,
  computeStickyOffsets,
  lastStickyIndex,
  applyRangeSelection,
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
  rangeBetween,
  resizeColumn,
  RESIZE_KEY_STEP,
  selectionState,
  sortRowsByColumn,
  toggleAllIds,
  toggleColumnVisibility,
  toggleId,
  visibleColumnsOf,
  type KapiuaraTableColumnVisibility,
  type KapiuaraTableColumnWidths,
  type ScrollWindow,
  type KapiuaraTableSortState,
  type KapiuaraTableSortValue,
  type KapiuaraTableFilterState,
  readCell,
  rowSelectLabel
} from "./tableLogic";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";
import "../overlays/overlays.css";
import "./KapiuaraTable.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type {
  KapiuaraTableSortDirection,
  KapiuaraTableSortState,
  KapiuaraTableSortValue,
  KapiuaraTableFilterState
} from "./tableLogic";

/** Valor primitivo de una celda para copiar, filtrar o exportar (`null`/`undefined` = vacío). */
export type KapiuaraTableCellValue = string | number | boolean | Date | null | undefined;

/** Lo común a toda columna de `KapiuaraTable<T>` (todo salvo `key` y `render`). */
type KapiuaraTableColumnBase<T> = {
  /** Encabezado de la columna. */
  label: ReactNode;
  /** Ancho en px. En columnas `sticky` fija el ancho y el offset de las siguientes. */
  width?: number;
  /** Se clava a la izquierda (después de la columna de checkboxes, si hay). */
  sticky?: boolean;
  /** Absorbe el ancho sobrante (permite wrap). Pensada para UNA columna. */
  flex?: boolean;
  /** Alineación del contenido de la celda y del encabezado. */
  align?: "left" | "center" | "right";
  /** Muestra el botón copiar al hacer hover sobre la celda. */
  copyable?: boolean;
  /** Valor a copiar (default: `row[key]`). */
  copyValue?: (row: T) => KapiuaraTableCellValue;
  /** Click en el header ordena asc/desc/ninguno. */
  sortable?: boolean;
  /** Valor por el que se ordena (default: `row[key]`). */
  sortValue?: (row: T) => KapiuaraTableSortValue;
  /** Se puede ocultar desde el menú "Columnas". Default `true`; con `false` nunca se oculta. */
  hideable?: boolean;
  /** Se puede redimensionar arrastrando el borde. Default: el valor de `resizableColumns`. */
  resizable?: boolean;
  /** Ancho mínimo (px) al redimensionar. Default 60. */
  minWidth?: number;
  /** Entra en el filtro de la tabla (en "Todas" y en el selector de columna). Default `true`. */
  filterable?: boolean;
  /** Texto con el que compara el filtro, p. ej. para celdas que muestran un badge (default: `row[key]`). */
  filterValue?: (row: T) => KapiuaraTableCellValue;
  /** Valor exportado al CSV (default: `copyValue` o `row[key]`). */
  csvValue?: (row: T) => KapiuaraTableCellValue;
};

/**
 * Columna de `KapiuaraTable<T>`. Sin `render`, `key` tiene que ser una propiedad de la fila (es lo que se
 * muestra, y un error de tipeo no compila); con `render`, `key` es un identificador libre.
 */
export type KapiuaraTableColumn<T> = KapiuaraTableColumnBase<T> &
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

/** Opciones de "Exportar CSV". */
export type KapiuaraTableCsvOptions<T = never> = {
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
export type KapiuaraTableLabels = {
  /** Contenido sin filas (lo pisa `emptyMessage`). */
  empty: string;
  /** Contenido durante la carga con `loadingRows={0}` (lo pisa `loadingMessage`). */
  loading: string;
  selectAll: string;
  /** Checkbox de una fila sin etiqueta propia: "Seleccionar fila 3". */
  selectRow: string;
  /** Checkbox de una fila con etiqueta (`rowLabel` o la primera columna): "Seleccionar Ana". */
  selectRowNamed: string;
  copy: string;
  actions: string;
  moreActions: string;
  sortBy: string;
  rowsPerPage: string;
  prevPage: string;
  nextPage: string;
  expandRow: string;
  columns: string;
  resizeColumn: string;
  filter: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Conector "N de M": contador del filtro y rango del footer ("1–10 de 42"). */
  of: string;
  exportCsv: string;
};

export const DEFAULT_TABLE_LABELS: KapiuaraTableLabels = {
  empty: "Sin resultados",
  loading: "Cargando…",
  selectAll: "Seleccionar todo",
  selectRow: "Seleccionar fila",
  selectRowNamed: "Seleccionar",
  copy: "Copiar",
  actions: "Acciones",
  moreActions: "Más acciones",
  sortBy: "Ordenar por",
  rowsPerPage: "Filas por página",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  expandRow: "Expandir fila",
  columns: "Columnas",
  resizeColumn: "Redimensionar columna",
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de",
  exportCsv: "Exportar CSV"
};

/** Paginación presentacional: la tabla NO recorta `rows`, el padre pasa la página actual. */
export type KapiuaraTablePagination = {
  /** Página actual (desde 1). */
  page: number;
  pageSize: number;
  /** Total de filas (de todas las páginas). */
  total: number;
  onPageChange: (page: number) => void;
  /** Con `onPageSizeChange`, muestra el selector de filas por página. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
};

/** `className`/`style`/`id` (`KapiuaraRootProps`) van a la carcasa `.kapiuara-table-shell` (herramientas + tabla + pie). */
export type KapiuaraTableProps<T, K extends keyof T = keyof T> = KapiuaraRootProps & {
  /** Definición de columnas (clave, encabezado, render, orden, filtro, ancho…). */
  columns: ReadonlyArray<KapiuaraTableColumn<T>>;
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
  labels?: KapiuaraLabelsOverride<KapiuaraTableLabels> | undefined;
  /** Columna de acciones: contenido custom por fila (botones). */
  actions?: (row: T) => ReactNode;
  /** Agrega el botón ⋯ en la columna de acciones, con estos ítems. */
  rowMenu?: (row: T) => KapiuaraMenuItem[];
  /** Menú contextual de la tabla (doble click derecho). */
  contextMenu?: KapiuaraMenuItem[];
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
  /** Con `selectable` y selección no vacía: barra sticky de acciones masivas con las acciones que devuelve esta función. */
  bulkActions?: (ctx: { ids: Array<T[K]>; clear: () => void }) => ReactNode;
  /** Con `selectable`: Shift+clic selecciona (o deselecciona) el rango desde la última fila tildada. Default `true`. */
  rangeSelect?: boolean;
  /** Renderiza sólo las filas visibles (altura fija `rowHeight`). */
  virtual?: boolean;
  /** Alto fijo de fila en px para `virtual`. */
  rowHeight?: number;
  /** Orden controlado (`null` = sin orden). Sin esta prop la tabla maneja su propio estado. */
  sort?: KapiuaraTableSortState | null;
  /** Orden inicial sin control. */
  defaultSort?: KapiuaraTableSortState | null;
  /** Se llama al cambiar el orden desde el header. */
  onSortChange?: (sort: KapiuaraTableSortState | null) => void;
  /** No reordena localmente (el servidor ya ordenó); el header igual emite `onSortChange`. */
  manualSort?: boolean;
  /** Footer de paginación (modo servidor/presentacional). */
  pagination?: KapiuaraTablePagination;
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
  columnVisibility?: KapiuaraTableColumnVisibility;
  /** Visibilidad inicial sin control. */
  defaultColumnVisibility?: KapiuaraTableColumnVisibility;
  /** Se llama al mostrar u ocultar columnas. */
  onColumnVisibilityChange?: (visibility: KapiuaraTableColumnVisibility) => void;
  /** Habilita el redimensionado por arrastre en todas las columnas (salvo `resizable: false`). */
  resizableColumns?: boolean;
  /** Anchos controlados (`key → px`). Sin esta prop la tabla maneja su estado. */
  columnWidths?: KapiuaraTableColumnWidths;
  /** Anchos iniciales sin control. */
  defaultColumnWidths?: KapiuaraTableColumnWidths;
  /** Se llama al soltar un redimensionado, con los anchos confirmados. */
  onColumnWidthsChange?: (widths: KapiuaraTableColumnWidths) => void;
  /**
   * Filtro de la tabla: un campo de texto y, al lado, la columna donde buscar ("Todas" por defecto =
   * columnas visibles con `filterable` distinto de `false`). Cada palabra tiene que aparecer en alguna
   * de esas columnas, sin distinguir mayúsculas ni acentos. Con filtro activo muestra "N de M".
   */
  filterable?: boolean;
  /** Filtro controlado (`column: null` = todas). Sin esta prop la tabla maneja su estado. */
  filter?: KapiuaraTableFilterState;
  /** Filtro inicial sin control. */
  defaultFilter?: KapiuaraTableFilterState;
  /** Se llama al cambiar el filtro (con `manualFilter`, con debounce mientras se tipea). */
  onFilterChange?: (filter: KapiuaraTableFilterState) => void;
  /** Modo servidor: no filtra localmente; sólo emite `onFilterChange` (para backends paginados). */
  manualFilter?: boolean;
  /** Debounce (ms) del texto con `manualFilter`. Default 300. */
  filterDebounce?: number;
  /**
   * Botón "Exportar CSV": baja las filas filtradas y ordenadas con las columnas visibles (o las `rows`
   * de las opciones, para exportar todo cuando la tabla recibe solo una página).
   */
  exportCsv?: boolean | KapiuaraTableCsvOptions<T>;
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

const EMPTY_FILTER: KapiuaraTableFilterState = { text: "", column: null };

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
  c: KapiuaraTableColumn<T>,
  kind: "th" | "td",
  widths: KapiuaraTableColumnWidths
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

const cellClass = <T,>(c: KapiuaraTableColumn<T>, isLastSticky = false) =>
  `${c.sticky ? "is-sticky" : ""}${c.sticky && isLastSticky ? " is-sticky-last" : ""}${c.flex ? " is-flex" : ""}${c.align ? ` is-align-${c.align}` : ""}`;

const renderCell = <T,>(
  c: KapiuaraTableColumn<T>,
  r: T,
  text: KapiuaraTableLabels,
  onCopy: ((value: unknown) => void) | undefined
): ReactNode => {
  const content = c.render ? c.render(r) : (readCell(r, c.key) as ReactNode);
  if (!c.copyable) return content;
  const value = c.copyValue ? c.copyValue(r) : readCell(r, c.key);
  return (
    <span className="kapiuara-cell">
      <span className="kapiuara-cell__v">{content}</span>
      <button
        type="button"
        className="kapiuara-cell__copy"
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
 * Tabla de Suave: header y columnas sticky, selección (controlada o interna), ordenamiento
 * por header, columna de acciones fija, copiar por celda, virtualización de altura fija,
 * drag-scroll con click derecho y menú contextual con doble click derecho.
 */
export function KapiuaraTable<T, K extends keyof T = keyof T>({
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
  virtual = false,
  rowHeight = 46,
  sort,
  defaultSort = null,
  onSortChange,
  manualSort = false,
  pagination,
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
  mobileCards = false
}: KapiuaraTableProps<T, K>) {
  type Id = T[K];
  const text = useLabels("table", DEFAULT_TABLE_LABELS, labels);
  const emptyContent = emptyMessage === undefined ? text.empty : emptyMessage;
  const loadingContent = loadingMessage === undefined ? text.loading : loadingMessage;
  const locale = useKapiuaraLocale();

  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [rowMenuState, setRowMenuState] = useState<{
    x: number;
    y: number;
    items: KapiuaraMenuItem[];
  } | null>(null);
  /* Scroll de la tabla virtual: sólo se guarda cuando cambia el rango visible (ver nextScrollWindow). */
  const [scrollWin, setScrollWin] = useState<ScrollWindow>({ scrollTop: 0, viewHeight: DEFAULT_VIEW_HEIGHT });
  const ref = useDragScroll({ onMenu: contextMenu ? (x, y) => setMenu({ x, y }) : undefined });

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
  const anchorId = useRef<Id | null>(null);

  /* ---- orden: controlado si llega `sort`, interno si no ---- */
  const sortControlled = sort !== undefined;
  const [innerSort, setInnerSort] = useState<KapiuaraTableSortState | null>(defaultSort);
  const activeSort = sortControlled ? sort : innerSort;
  const changeSort = (key: string) => {
    const next = nextSortState(activeSort, key);
    if (!sortControlled) setInnerSort(next);
    onSortChange?.(next);
  };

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
  const [innerVisibility, setInnerVisibility] = useState<KapiuaraTableColumnVisibility>(
    defaultColumnVisibility ?? {}
  );
  const visibility = visibilityControlled ? columnVisibility : innerVisibility;
  const [toggleOpen, setToggleOpen] = useState(false);
  const toggleColumn = (key: string) => {
    const next = toggleColumnVisibility(visibility, key);
    if (!visibilityControlled) setInnerVisibility(next);
    onColumnVisibilityChange?.(next);
  };

  /* ---- anchos de columnas: controlados si llega `columnWidths`, internos si no ---- */
  const widthsControlled = columnWidths !== undefined;
  const [innerWidths, setInnerWidths] = useState<KapiuaraTableColumnWidths>(defaultColumnWidths ?? {});
  const widths = widthsControlled ? columnWidths : innerWidths;
  const commitWidths = (next: KapiuaraTableColumnWidths) => {
    if (!widthsControlled) setInnerWidths(next);
    onColumnWidthsChange?.(next);
  };
  const drag = useRef<ResizeDrag | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  const visibleColumns = useMemo(() => visibleColumnsOf(columns, visibility), [columns, visibility]);

  /* ---- filtro de la tabla: controlado si llega `filter`, interno si no ---- */
  const filterControlled = filter !== undefined;
  const [innerFilter, setInnerFilter] = useState<KapiuaraTableFilterState>(defaultFilter);
  const activeFilter = filterControlled ? filter : innerFilter;
  const commitFilter = (next: KapiuaraTableFilterState) => {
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
  const lefts = useMemo(
    () =>
      computeStickyOffsets(
        visibleColumns.map((c) => ({ sticky: c.sticky, width: effectiveColumnWidth(c, widths) })),
        (selectable ? CHECKBOX_COL_WIDTH : 0) + (expandable ? EXPANDER_COL_WIDTH : 0)
      ),
    [visibleColumns, widths, selectable, expandable]
  );
  /** Índice de la última columna sticky: sólo ella dibuja la sombra del borde sticky↔scroll. */
  const lastSticky = useMemo(() => lastStickyIndex(visibleColumns), [visibleColumns]);
  const hideableColumns = columns.filter((c) => c.hideable !== false);
  const hasActions = Boolean(actions || rowMenu);
  const colSpan = visibleColumns.length + (selectable ? 1 : 0) + (hasActions ? 1 : 0) + (expandable ? 1 : 0);

  /* ids seleccionables: "seleccionar todo" sólo afecta a estas filas */
  const allIds = useMemo(
    () => sortedRows.filter((r) => (isRowSelectable ? isRowSelectable(r) : true)).map((r) => r[keyField]),
    [sortedRows, keyField, isRowSelectable]
  );
  const headerState = selectionState(allIds, sel);

  /** Alterna una fila; con Shift y un ancla válida aplica el mismo estado a todo el tramo. */
  const activateRow = (id: Id, shift: boolean) => {
    const select = !sel.has(id);
    const anchor = anchorId.current;
    if (rangeSelect && shift && anchor !== null && anchor !== id) {
      const range = rangeBetween(allIds, anchor, id);
      if (range.length > 0) {
        commitSelection(applyRangeSelection(sel, range, select));
        return;
      }
    }
    anchorId.current = id;
    commitSelection(toggleId(sel, id));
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

  const measure = useCallback(() => {
    const el = ref.current;
    if (el) commitScroll(el);
  }, [ref, commitScroll]);

  useLayoutEffect(() => {
    if (virtual) measure();
  }, [virtual, maxHeight, rowHeight, measure]);

  useEffect(() => {
    const el = ref.current;
    if (!virtual || !el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [virtual, ref, measure]);

  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    if (virtual) commitScroll(e.currentTarget);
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
  const csvOptions: KapiuaraTableCsvOptions<T> = typeof exportCsv === "object" ? exportCsv : {};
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

  const headerContent = (c: KapiuaraTableColumn<T>): ReactNode => {
    if (!c.sortable) return c.label;
    const dir = activeSort?.key === c.key ? activeSort.direction : "none";
    return (
      <button
        type="button"
        className={`kapiuara-thsort${dir !== "none" ? " is-active" : ""}`}
        onClick={() => changeSort(c.key)}
        title={typeof c.label === "string" ? `${text.sortBy} ${c.label}` : undefined}
      >
        <span>{c.label}</span>
        {sortIcon(dir)}
      </button>
    );
  };

  const ariaSort = (c: KapiuaraTableColumn<T>): "ascending" | "descending" | "none" | undefined => {
    if (!c.sortable) return undefined;
    if (activeSort?.key !== c.key) return "none";
    return activeSort.direction === "asc" ? "ascending" : "descending";
  };

  /* ---- redimensionado ---- */
  const isResizable = (c: KapiuaraTableColumn<T>) => c.resizable ?? resizableColumns;
  const minOf = (c: KapiuaraTableColumn<T>) => c.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;

  /*
   * Arrastre: el ancho borrador se pinta directo en el DOM (celdas de la columna + `left` de las
   * sticky) a lo sumo una vez por frame, sin re-renderizar filas. El estado `widths` y
   * `onColumnWidthsChange` se confirman una sola vez al soltar; al cancelar se restaura el estilo.
   */
  const resizeCtx = useRef({ visibleColumns, widths, lefts, offset: 0 });
  resizeCtx.current = {
    visibleColumns,
    widths,
    lefts,
    offset: (selectable ? CHECKBOX_COL_WIDTH : 0) + (expandable ? EXPANDER_COL_WIDTH : 0)
  };
  /** Estilo inline original (el que puso React) de cada celda tocada durante el arrastre. */
  const draftTouched = useRef(new Map<HTMLElement, string>());
  /** `left` pintado por columna durante el arrastre en curso. */
  const draftPaintedLefts = useRef(new Map<string, number | undefined>());
  const [paintDraft] = useState(() =>
    rafThrottle((d: ResizeDrag) => {
      const table = tableRef.current;
      if (!table) return;
      const ctx = resizeCtx.current;
      const draftLefts = draftStickyLefts(ctx.visibleColumns, ctx.widths, d.key, d.width, ctx.offset);
      ctx.visibleColumns.forEach((c, i) => {
        const isTarget = c.key === d.key;
        const painted = draftPaintedLefts.current.get(c.key);
        if (!isTarget && !needsDraftLeftPaint(draftLefts[i], ctx.lefts[i], painted)) return;
        draftPaintedLefts.current.set(c.key, draftLefts[i]);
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
  };
  useEffect(() => () => paintDraft.cancel(), [paintDraft]);

  const startResize = (e: PointerEvent<HTMLDivElement>, c: KapiuaraTableColumn<T>) => {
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

  const keyResize = (e: KeyboardEvent<HTMLDivElement>, c: KapiuaraTableColumn<T>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const th = e.currentTarget.parentElement;
    const current = widths[c.key] ?? (th ? th.getBoundingClientRect().width : (c.width ?? 120));
    const delta = e.key === "ArrowRight" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP;
    commitWidths(resizeColumn(widths, c.key, current, delta, minOf(c)));
  };

  const resizeHandle = (c: KapiuaraTableColumn<T>): ReactNode => {
    if (!isResizable(c)) return null;
    const label = typeof c.label === "string" ? ` ${c.label}` : "";
    const now = widths[c.key] ?? c.width;
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`${text.resizeColumn}${label}`}
        aria-valuemin={minOf(c)}
        aria-valuenow={now === undefined ? undefined : clampColumnWidth(now, minOf(c))}
        tabIndex={0}
        className="kapiuara-colresize"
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
    <tr className="kapiuara-table-staterow">
      <td colSpan={colSpan} className="kapiuara-table-state">
        {loading && <Loader2 size={16} strokeWidth={2.2} className="kapiuara-table-spin" aria-hidden />}
        <span>{content}</span>
      </td>
    </tr>
  );

  const skeletonBar = (c: KapiuaraTableColumn<T>, i: number, row: number) => {
    const width = c.flex
      ? `${[70, 55, 80][row % 3]}%`
      : Math.max(
          32,
          Math.min(SKELETON_WIDTHS[(i + row) % SKELETON_WIDTHS.length] ?? 72, (c.width ?? 120) - 36)
        );
    return <KapiuaraSkeleton width={width} height={14} radius={6} />;
  };

  const skeletonRows = Array.from({ length: loadingRows }, (_, row) => (
    <tr key={`sk-${row}`} className="kapiuara-table-skrow" aria-hidden>
      {selectable && (
        <td className="is-sticky kapiuara-cbcol" style={{ left: 0 }}>
          <KapiuaraSkeleton width={16} height={16} radius={5} />
        </td>
      )}
      {expandable && <td className="kapiuara-expandcol" />}
      {visibleColumns.map((c, i) => (
        <td
          key={c.key}
          data-col={c.key}
          className={cellClass(c, i === lastSticky)}
          style={{ left: lefts[i], ...columnBoxStyle(c, "td", widths) }}
        >
          {skeletonBar(c, i, row)}
        </td>
      ))}
      {hasActions && (
        <td className="kapiuara-actcol">
          <KapiuaraSkeleton width={28} height={14} radius={6} style={{ marginLeft: "auto" }} />
        </td>
      )}
    </tr>
  ));

  const bulkBar =
    selectable && bulkActions && selectedList.length > 0 ? (
      <KapiuaraBulkBar count={selectedList.length} onClear={clearSelection} placement={bulkActionsPlacement}>
        {bulkActions({ ids: selectedList, clear: clearSelection })}
      </KapiuaraBulkBar>
    ) : null;

  return (
    <div
      id={id}
      style={style}
      className={joinClasses(
        "kapiuara-table-shell",
        card && "kapiuara-table-shell--card",
        fill && "kapiuara-table-shell--fill",
        cards && "kapiuara-table-shell--cards",
        className
      )}
    >
      {bulkActionsPlacement === "top" && bulkBar}
      {(filterable || exportCsv || (columnToggle && hideableColumns.length > 0)) && (
        <div className="kapiuara-tabletools">
          {filterable && (
            <KapiuaraTableFilter
              value={activeFilter}
              onChange={commitFilter}
              columns={visibleColumns}
              count={manualFilter ? undefined : { shown: sortedRows.length, total: rows.length }}
              debounce={manualFilter ? filterDebounce : 0}
              labels={text}
            />
          )}
          {exportCsv && (
            <button type="button" className="kapiuara-filterchip" onClick={downloadCsv}>
              <Download size={14} strokeWidth={2.2} />
              <span className="kapiuara-strong">{text.exportCsv}</span>
            </button>
          )}
          {columnToggle && hideableColumns.length > 0 && (
            <div
              className="kapiuara-dropdown"
              onKeyDown={(e) => {
                if (e.key === "Escape") setToggleOpen(false);
              }}
            >
              <button
                type="button"
                className="kapiuara-filterchip"
                onClick={() => setToggleOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={toggleOpen}
              >
                <Columns3 size={14} strokeWidth={2.2} />
                <span className="kapiuara-strong">{text.columns}</span>
                <ChevronDown size={14} strokeWidth={2.2} color="var(--kapiuara-muted-2)" />
              </button>
              {toggleOpen && (
                <>
                  <div className="kapiuara-dropdown__backdrop" onClick={() => setToggleOpen(false)} />
                  <div
                    className="kapiuara-menu kapiuara-dropdown__menu kapiuara-dropdown__menu--down kapiuara-tabletools__menu"
                    role="menu"
                    aria-label={text.columns}
                  >
                    {hideableColumns.map((c) => {
                      const shown = visibility[c.key] !== false;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          role="menuitemcheckbox"
                          aria-checked={shown}
                          className={`kapiuara-menu__item${shown ? " kapiuara-menu__item--on" : ""}`}
                          onClick={() => toggleColumn(c.key)}
                        >
                          <span>{c.label}</span>
                          {shown && <Check size={14} strokeWidth={2.6} color="var(--kapiuara-primary)" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
      <div
        className="kapiuara-tablewrap"
        ref={ref}
        style={fill ? undefined : { maxHeight }}
        onScroll={onScroll}
      >
        <table
          ref={tableRef}
          className={`kapiuara-table2${virtual ? " is-virtual" : ""}${density === "card" ? " kapiuara-table2--card" : ""}${rowHover ? " kapiuara-table2--hover" : ""}`}
        >
          <thead>
            <tr>
              {selectable && (
                <th className="is-sticky kapiuara-cbcol" style={{ left: 0 }}>
                  <label className="kapiuara-check kapiuara-check--block">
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
                </th>
              )}
              {expandable && <th className="kapiuara-expandcol" />}
              {visibleColumns.map((c, i) => (
                <th
                  key={c.key}
                  data-col={c.key}
                  className={`${cellClass(c, i === lastSticky)}${c.sortable ? " is-sortable" : ""}`}
                  aria-sort={ariaSort(c)}
                  style={{ left: lefts[i], ...columnBoxStyle(c, "th", widths), textAlign: c.align }}
                >
                  {headerContent(c)}
                  {resizeHandle(c)}
                </th>
              ))}
              {hasActions && <th className="kapiuara-actcol">{text.actions}</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (loadingRows > 0 ? skeletonRows : stateRow(loadingContent, true))}
            {!loading && sortedRows.length === 0 && stateRow(emptyContent)}
            {!loading && sortedRows.length > 0 && padTop > 0 && (
              <tr aria-hidden style={{ height: padTop }}>
                <td colSpan={colSpan} className="kapiuara-table-pad" />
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
                    lefts={lefts}
                    lastSticky={lastSticky}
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
                <td colSpan={colSpan} className="kapiuara-table-pad" />
              </tr>
            )}
          </tbody>
        </table>
        {menu && contextMenu && (
          <KapiuaraContextMenu open x={menu.x} y={menu.y} items={contextMenu} onClose={() => setMenu(null)} />
        )}
        {rowMenuState && (
          <KapiuaraContextMenu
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
        <div className="kapiuara-tablefoot">
          <div className="kapiuara-tablefoot__l">
            <span>
              {info.from}–{info.to} {text.of} {pagination.total}
            </span>
            {pagination.pageSizeOptions && pagination.onPageSizeChange && (
              <div className="kapiuara-tablefoot__size">
                <span>{text.rowsPerPage}</span>
                <KapiuaraSelect
                  size="sm"
                  searchable={false}
                  aria-label={text.rowsPerPage}
                  options={pagination.pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
                  value={String(pagination.pageSize)}
                  onChange={(v) => {
                    if (v !== null) pagination.onPageSizeChange?.(Number(v));
                  }}
                />
              </div>
            )}
          </div>
          <div className="kapiuara-tablefoot__r">
            <button
              type="button"
              className="kapiuara-tablefoot__btn"
              aria-label={text.prevPage}
              aria-disabled={info.canPrev ? undefined : true}
              onClick={() => {
                if (info.canPrev) pagination.onPageChange(info.page - 1);
              }}
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>
            <span>
              {info.page} / {info.totalPages}
            </span>
            <button
              type="button"
              className="kapiuara-tablefoot__btn"
              aria-label={text.nextPage}
              aria-disabled={info.canNext ? undefined : true}
              onClick={() => {
                if (info.canNext) pagination.onPageChange(info.page + 1);
              }}
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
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
  columns: ReadonlyArray<KapiuaraTableColumn<T>>;
  lefts: ReadonlyArray<number | undefined>;
  lastSticky: number;
  widths: KapiuaraTableColumnWidths;
  text: KapiuaraTableLabels;
  onCopy: ((value: unknown) => void) | undefined;
  hasActions: boolean;
  actions: ((row: T) => ReactNode) | undefined;
  rowMenu: ((row: T) => KapiuaraMenuItem[]) | undefined;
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
  lefts,
  lastSticky,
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
          <td className="is-sticky kapiuara-cbcol" style={{ left: 0 }}>
            <label className="kapiuara-check kapiuara-check--block">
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
          <td className="kapiuara-expandcol">
            <button
              type="button"
              className="kapiuara-expandcol__btn"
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
            className={cellClass(c, i === lastSticky)}
            style={{ left: lefts[i], ...columnBoxStyle(c, "td", widths), textAlign: c.align }}
            data-label={
              typeof c.label === "string" || typeof c.label === "number" ? String(c.label) : undefined
            }
          >
            {renderCell(c, r, text, onCopy)}
          </td>
        ))}
        {hasActions && (
          <td className="kapiuara-actcol">
            <div className="kapiuara-actcol__in">
              {actions ? actions(r) : null}
              {rowMenu && (
                <button
                  type="button"
                  className="kapiuara-actcol__dots"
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
        <tr className="kapiuara-subrow">
          <td colSpan={colSpan}>{renderSubComponent(r)}</td>
        </tr>
      )}
    </>
  );
}

const TableRow = memo(TableRowImpl) as typeof TableRowImpl;
