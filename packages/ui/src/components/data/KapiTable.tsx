import { useDelayedBusy } from "../inputs/useDelayedBusy";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Key,
  type MouseEvent,
  type UIEvent
} from "react";
import { RefreshCw } from "lucide-react";
import { downloadBlob } from "../../hooks/downloadLogic";
import type { KapiXlsxValue } from "../../hooks/xlsxLogic";
import { useDragScroll } from "../../hooks/useDragScroll";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useNarrowerThan } from "../../hooks/useNarrowerThan";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useAsyncTasks } from "../../hooks/useAsyncTasks";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { lengthValue } from "../layout/layoutPrimitives";
import { KapiBulkBar } from "../feedback/KapiBulkBar";
import { KapiPaginationFooter } from "./KapiPaginationFooter";
import { useKapiFormatLocale, useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import {
  CHECKBOX_COL_WIDTH,
  CHECKBOX_PRESETS_COL_WIDTH,
  computePagination,
  computeStickyOffsets,
  computeStickyRightOffsets,
  firstRightStickyIndex,
  lastStickyIndex,
  stickySideOf,
  buildCsv,
  csvFileName,
  csvHeaderOf,
  filterRows,
  filterSearchColumns,
  effectiveColumnWidth,
  EXPANDER_COL_WIDTH,
  nextSortState,
  sortRowsByColumn,
  toggleAllIds,
  toggleColumnVisibility,
  toggleId,
  setColumnPin,
  pinColumns,
  stickyKeysOf,
  tableWrapClass,
  visibleColumnsOf,
  type KapiTableColumnPinning,
  type TableColumnPinningInput,
  type KapiTableStickySide,
  type KapiTableColumnVisibility,
  type KapiTableColumnWidths,
  type KapiTableSortState,
  type KapiTableFilterState,
  readCell,
  rowSelectLabel,
  VIRTUAL_BUFFER
} from "./tableLogic";
import { useVirtualList } from "../../hooks/useVirtualList";
import type { VirtualKey } from "../../hooks/virtualListLogic";
import { joinClasses } from "../rootProps";
import { slot } from "../slotsLogic";
import { TABLE_SLOTS } from "./tableSlots";
import { DEFAULT_TABLE_LABELS } from "./tableLabels";
import {
  actColClass,
  ariaSortOf,
  cellClass,
  columnBoxStyle,
  flexShare,
  headerContent,
  skeletonBar,
  stateRow,
  stickyInset,
  type StickyLayout
} from "./tableCells";
import { useRowKeyWarning } from "./useRowKeyWarning";
import { useTableEdges } from "./useTableEdges";
import { useFitColumns } from "./useFitColumns";
import { clientPage, DEFAULT_CLIENT_PAGE_SIZE, isClientPagination } from "./tablePaginationLogic";
import { useColumnResize } from "./useColumnResize";
import { KapiTableToolbar } from "./KapiTableToolbar";
import { TableDatasetNotice, useTableSelection } from "./useTableSelection";
import { headerMenuItems } from "./tableHeaderMenu";
import type {
  KapiTableContext,
  KapiTableActionHandler,
  KapiTableCsvOptions,
  KapiTableXlsxOptions,
  KapiTableKey,
  KapiTableKeyField,
  KapiTablePagination,
  KapiTableProps
} from "./tableTypes";
import { useControllableState } from "../../hooks/useControllableState";
import { useShallowStable } from "../../hooks/shallowStable";
import { TableRow, type RowHandlers, type TableRowSlots } from "./KapiTableRow";
import { TableFooter } from "./KapiTableFooter";
import "../inputs/checkControl.css";
import "../overlays/dropdown.css";
import "./KapiTable.css";
import { TableCardSort } from "./tableCardSort";

export { DEFAULT_TABLE_LABELS } from "./tableLabels";
export type {
  KapiTableCellValue,
  KapiTableCardSpot,
  KapiTableClassNames,
  KapiTableColumn,
  KapiTableContext,
  KapiTableActionHandler,
  KapiTableActionItem,
  KapiTableAction,
  KapiTableCsvOptions,
  KapiTableXlsxOptions,
  KapiTableSelectionPreset,
  KapiTableDataset,
  KapiTableFooterCell,
  KapiTableFooterRow,
  KapiTablePagination,
  KapiTableClientPagination,
  KapiTableGetRowKey,
  KapiTableKey,
  KapiTableKeyField,
  KapiTableProps,
  KapiTableRowHooks
} from "./tableTypes";
export type { KapiTableRowAttributes } from "./rowClickLogic";
import { rowLinkKey } from "./rowClickLogic";
import { layoutSizeOf } from "../../hooks/layoutSize";
export type { KapiTableLabels } from "./tableLabels";
export type {
  KapiTableSortDirection,
  KapiTableSortState,
  KapiTableSortValue,
  KapiTableFilterState
} from "./tableLogic";

const DEFAULT_VIEW_HEIGHT = 600;
/** Alto de fila virtual por defecto (fijo) y estimado de `rowHeight="auto"`. */
const DEFAULT_ROW_HEIGHT = 46;
const DEFAULT_LOADING_ROWS = 5;

const EMPTY_FILTER: KapiTableFilterState = { text: "", column: null };
/** Lista vacía estable para el default de selección y expansión. */
const NO_IDS: ReadonlyArray<never> = [];

/** Bajo este ancho cada fila es una tarjeta: el de `@container kapi-table` en `KapiTable.css`. */
const CARDS_WIDTH = 600;

/** El valor de una celda como lo guarda Excel; otra cosa (una lista) va como texto, igual que en el CSV. */
const toXlsxValue = (value: unknown): KapiXlsxValue =>
  value === null ||
  value === undefined ||
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean" ||
  value instanceof Date
    ? value
    : String(value);

/**
 * Tabla: header y columnas sticky, selección (controlada o interna), ordenamiento
 * por header, columna de acciones fija, copiar por celda, virtualización de altura fija,
 * drag-scroll con click derecho y menú contextual con doble click derecho.
 */
export function KapiTable<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>>({
  columns: columnsProp,
  rows,
  keyField = "id" as K,
  getRowKey,
  maxHeight,
  fill = false,
  minHeight,
  caption,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  footer,
  bulkActionsPlacement = "bottom",
  className,
  classNames,
  style,
  id,
  ref: shellRefProp,
  dockTools = true,
  labels,
  actions,
  rowMenu,
  contextMenu,
  onCopy,
  selectable = false,
  rowSelect = false,
  rowLabel,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  bulkActions,
  rangeSelect = true,
  selectionPresets,
  virtual = false,
  rowHeight = DEFAULT_ROW_HEIGHT,
  estimatedRowHeight = DEFAULT_ROW_HEIGHT,
  sort,
  defaultSort = null,
  onSortChange,
  manualSort = false,
  pagination,
  resetPageKey = "",
  dataset,
  loading = false,
  stale = false,
  loadingRows,
  card = false,
  emptyMessage,
  loadingMessage,
  isRowSelectable,
  isRowExpandable,
  renderSubComponent,
  expandedIds,
  defaultExpandedIds,
  onExpandedIdsChange,
  density = "default",
  rowHover = false,
  cellWeight,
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
  filterColumnSelect = true,
  exportCsv,
  exportXlsx,
  toolbar,
  toolbarActions,
  onRefresh,
  mobileCards = false,
  onRowClick,
  getRowProps,
  rowTone,
  getRowHref,
  linkColumn,
  onRowNavigate
}: KapiTableProps<T, K>) {
  type Id = T[K];
  /* Props que la app suele escribir inline (`columns={[…]}`, `labels={{…}}`): se comparan por
     contenido superficial para no invalidar los memos ni las filas memoizadas en cada render. */
  const columns = useShallowStable(columnsProp);
  const text = useLabels("table", DEFAULT_TABLE_LABELS, useShallowStable(labels));
  const emptyContent = emptyMessage === undefined ? text.empty : emptyMessage;
  // Progress bar for a background refresh (rows kept): only after a short delay, so a fast answer never flashes it.
  const staleBar = useDelayedBusy(stale);
  const loadingContent = loadingMessage === undefined ? text.loading : loadingMessage;
  const locale = useKapiLocale();
  const formatLocale = useKapiFormatLocale();

  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [rowMenuState, setRowMenuState] = useState<{
    x: number;
    y: number;
    items: readonly KapiMenuItem[];
  } | null>(null);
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

  /* Acciones async de la barra (`toolbarActions`, `onRefresh`): ocupadas mientras corren. */
  const tasks = useAsyncTasks();

  /* ---- orden: controlado si llega `sort`, interno si no ---- */
  const [activeSort, commitSort] = useControllableState<KapiTableSortState | null>(
    sort,
    defaultSort,
    onSortChange
  );
  const changeSort = (key: string) => commitSort(nextSortState(activeSort, key));

  /* ---- expansión: controlada si llega `expandedIds`, interna si no ---- */
  /* Alto variable: cada fila se mide al dibujarse, así entran filas expandidas y contenido que crece. */
  const autoHeight = virtual && rowHeight === "auto";
  const fixedRowHeight = rowHeight === "auto" ? undefined : rowHeight;
  const expandable = Boolean(renderSubComponent) && (!virtual || autoHeight);
  const [expandedArray, setExpandedArray] = useControllableState<ReadonlyArray<Id>>(
    expandedIds,
    defaultExpandedIds ?? NO_IDS,
    onExpandedIdsChange && ((ids) => onExpandedIdsChange([...ids]))
  );
  const expanded = useMemo<ReadonlySet<Id>>(() => new Set(expandedArray), [expandedArray]);
  const toggleExpanded = (id: Id) => setExpandedArray([...toggleId(expanded, id)]);

  /* ---- visibilidad de columnas: controlada si llega `columnVisibility`, interna si no ---- */
  const [visibility, commitVisibility] = useControllableState<KapiTableColumnVisibility>(
    columnVisibility,
    defaultColumnVisibility ?? {},
    onColumnVisibilityChange
  );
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

  /* ---- anchos de columnas: controlados si llega `columnWidths`, internos si no ---- */
  const [widthsValue, commitWidths] = useControllableState<KapiTableColumnWidths>(
    columnWidths,
    defaultColumnWidths ?? {},
    onColumnWidthsChange
  );
  const widths = useShallowStable(widthsValue);
  const tableRef = useRef<HTMLTableElement>(null);
  /* Herramientas acopladas: un `KapiFilterBar` justo antes de la tabla ofrece su lugar de herramientas
     y, sin filtro propio, la tabla las dibuja ahí (con un portal) en vez de en un renglón solo. Se
     resuelve antes del paint, así no hay un cuadro con el renglón propio. */
  const shellEl = useRef<HTMLDivElement | null>(null);
  const shellRef = useMergedRefs<HTMLDivElement>(shellEl, shellRefProp);
  const [toolsDock, setToolsDock] = useState<HTMLElement | null>(null);
  // Sin lista a propósito: el hermano anterior puede cambiar sin que cambie ninguna prop, y el setter
  // no vuelve a dibujar si el lugar es el mismo.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const prev = shellEl.current?.previousElementSibling;
    const host =
      dockTools && !filterable && prev?.classList.contains("kapi-filterbar")
        ? prev.querySelector<HTMLElement>(":scope > .kapi-filterbar__main > .kapi-filterbar__tools")
        : null;
    setToolsDock((current) => (current === host ? current : host));
  });

  /* ---- columnas fijadas: controladas si llega `pinnedColumns`, internas si no (arrancan con las `sticky`) ---- */
  // Sin ninguna prop de fijado la tabla no reordena: una `sticky` queda donde la puso el consumidor, como siempre.
  const pinningActive = columnPinning || pinnedColumns !== undefined || defaultPinnedColumns !== undefined;
  const [pinned, commitPinned] = useControllableState<TableColumnPinningInput, KapiTableColumnPinning>(
    pinnedColumns,
    () => defaultPinnedColumns ?? stickyKeysOf(columns),
    onPinnedColumnsChange
  );
  const changePin = (key: string, side: KapiTableStickySide | null) =>
    commitPinned(setColumnPin(pinned, key, side));
  const orderedColumns = useMemo(
    () => (pinningActive ? pinColumns(columns, pinned) : columns),
    [pinningActive, columns, pinned]
  );

  const visibleColumns = useShallowStable(
    useMemo(() => visibleColumnsOf(orderedColumns, visibility), [orderedColumns, visibility])
  );

  /* ---- filtro de la tabla: controlado si llega `filter`, interno si no ---- */
  const [activeFilter, commitFilter] = useControllableState<KapiTableFilterState>(
    filter,
    defaultFilter,
    onFilterChange
  );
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

  /* ---- paginación: servidor (el padre corta `rows`) o cliente (la tabla corta DESPUÉS de ordenar) ---- */
  const clientPaging = isClientPagination(pagination) ? pagination : undefined;
  const serverPaging = isClientPagination(pagination) ? undefined : pagination;
  const [clientPageValue, setClientPage] = useControllableState<number>(
    clientPaging?.page,
    clientPaging?.defaultPage ?? 1,
    clientPaging?.onPageChange
  );
  const [clientPageSize, setClientPageSize] = useControllableState<number>(
    clientPaging?.pageSize,
    clientPaging?.defaultPageSize ?? DEFAULT_CLIENT_PAGE_SIZE,
    clientPaging?.onPageSizeChange
  );
  // Filtro nuevo → página 1 ya en este render (sin dibujar un instante la página vieja); el efecto de
  // abajo confirma el cambio y avisa.
  const filterKey = `${activeFilter.column ?? ""}\u0000${activeFilter.text}\u0000${resetPageKey}`;
  const pagedFilterKey = useRef(filterKey);
  const filterChanged = clientPaging !== undefined && pagedFilterKey.current !== filterKey;
  const clientView = useMemo(
    () => (clientPaging ? clientPage(sortedRows, filterChanged ? 1 : clientPageValue, clientPageSize) : null),
    // `clientPaging` cambia de identidad en cada render del padre: alcanza con saber si está.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clientPaging !== undefined, sortedRows, filterChanged, clientPageValue, clientPageSize]
  );
  /** Filas que dibuja el cuerpo: la página en modo cliente; `rows` filtradas y ordenadas si no. */
  const bodyRows = clientView ? clientView.rows : sortedRows;
  /** Como en `KapiPagination`: sin vecinos en pantalla angosta, así la tira de números no salta de línea. */
  const narrowPager = useMediaQuery("(max-width: 767px)");
  /** Paginación normalizada para el pie, el contexto y la posición de cada fila. */
  const paging: KapiTablePagination | null = clientPaging
    ? {
        page: clientView?.info.page ?? 1,
        pageSize: clientPageSize,
        total: sortedRows.length,
        onPageChange: setClientPage,
        ...(clientPaging.pageSizeOptions && {
          pageSizeOptions: clientPaging.pageSizeOptions,
          onPageSizeChange: (size: number) => {
            setClientPageSize(size);
            if (clientPageValue !== 1) setClientPage(1);
          }
        }),
        showEdges: clientPaging.showEdges,
        variant: clientPaging.variant,
        siblings: clientPaging.siblings
      }
    : (serverPaging ?? null);
  // Página acotada (filas que se achicaron) o filtro nuevo: confirmar la página efectiva. Mientras
  // carga no se acota, así una `defaultPage` no se pierde antes de que lleguen las filas.
  const clientTarget =
    clientView && clientView.info.page !== clientPageValue && (!loading || filterChanged)
      ? clientView.info.page
      : null;
  const setClientPageRef = useRef(setClientPage);
  setClientPageRef.current = setClientPage;
  useEffect(() => {
    pagedFilterKey.current = filterKey;
    if (clientTarget !== null) setClientPageRef.current(clientTarget);
  }, [filterKey, clientTarget]);

  /* ---- selección: estado, tramos con Shift, condiciones y aviso del dataset ---- */
  /*
   * La clave de una fila sale de UN solo lugar. `getRowKey` gana sobre `keyField` porque es la
   * salida explícita del consumidor: la usa un wrapper genérico, donde el tipo de `keyField` no se
   * puede evaluar, y una fila cuyo id es opcional o `null`.
   */
  /*
   * `getRowKey` se lee por ref para que `claveDe` sea ESTABLE de verdad. Memoizarlo contra la
   * identidad de la prop no alcanza: el consumidor casi siempre escribe una flecha inline
   * (`getRowKey={(r) => r.id}`), que cambia en cada render, y entonces los memos de la selección
   * —que ahora dependen de `claveDe`— recalculaban en cada render, clic de fila incluido, con
   * `presetMatches` costando filas × condiciones. Lo que SÍ cambia la función es que la prop
   * aparezca o desaparezca, y eso es lo que entra en las dependencias.
   *
   * El precio: si el consumidor cambia cómo deriva la clave dejando las mismas filas, los ids
   * siguen hasta el próximo recálculo. Es el lado correcto del canje, porque una clave que cambia
   * para la misma fila ya es un defecto del consumidor: rompe la selección y las keys de React.
   */
  const getRowKeyRef = useRef(getRowKey);
  getRowKeyRef.current = getRowKey;
  const hayGetRowKey = getRowKey !== undefined;
  const claveDe = useCallback(
    (row: T): KapiTableKey => (hayGetRowKey ? getRowKeyRef.current!(row) : (row[keyField] as KapiTableKey)),
    [hayGetRowKey, keyField]
  );

  const {
    sel,
    commitSelection,
    clearSelection,
    selectedList,
    allIds,
    hasPresets,
    presetItems,
    headerState,
    datasetNotice,
    activateRow
  } = useTableSelection<T, K>({
    rows: bodyRows,
    claveDe,
    selectable,
    selectedIds,
    defaultSelectedIds,
    onSelectedIdsChange,
    isRowSelectable,
    selectionPresets,
    rangeSelect,
    dataset,
    loadingLabel: text.loading,
    locale
  });

  /* ---- columnas sticky ---- */
  const selectColWidth = hasPresets ? CHECKBOX_PRESETS_COL_WIDTH : CHECKBOX_COL_WIDTH;
  const lefts = useMemo(
    () =>
      computeStickyOffsets(
        visibleColumns.map((c) => ({ sticky: c.sticky, width: effectiveColumnWidth(c, widths) })),
        (selectable ? selectColWidth : 0) + (expandable ? EXPANDER_COL_WIDTH : 0)
      ),
    [visibleColumns, widths, selectable, selectColWidth, expandable]
  );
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
      const w = layoutSizeOf(th).width;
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
  /** Ítems del menú del encabezado abierto: se arman solo al abrirlo, nada por fila ni por render. */
  const headMenuColumn = headMenu ? visibleColumns.find((c) => c.key === headMenu.key) : undefined;
  const headMenuItems = headMenuColumn
    ? headerMenuItems(headMenuColumn, {
        sort: activeSort,
        pinned,
        canPin: columnPinning,
        canHide: columnToggle,
        visibleCount: visibleColumns.length,
        text,
        onSort: commitSort,
        onPin: changePin,
        onHide: toggleColumn
      })
    : [];
  const colSpan = visibleColumns.length + (selectable ? 1 : 0) + (hasActions ? 1 : 0) + (expandable ? 1 : 0);

  /*
   * Las partes que dibuja la fila, resueltas una vez acá y prestadas a `TableRow`.
   *
   * Las dependencias son los VALORES de `classNames`, no el objeto: una app escribe
   * `classNames={{ … }}` inline, así que su identidad cambia en cada render y memoizar contra ella
   * volvería a re-renderizar todas las filas (lo que `KapiTable.rowMemo.test.tsx` mide).
   */
  const rowSlots = useMemo<TableRowSlots>(
    () => ({
      cell: {
        cell: slot(TABLE_SLOTS, "cell", classNames),
        value: slot(TABLE_SLOTS, "cellValue", classNames),
        copy: slot(TABLE_SLOTS, "cellCopy", classNames),
        secondary: slot(TABLE_SLOTS, "cellSecondary", classNames)
      },
      expandButton: slot(TABLE_SLOTS, "expandButton", classNames),
      rowActions: slot(TABLE_SLOTS, "rowActions", classNames),
      rowMenuButton: slot(TABLE_SLOTS, "rowMenuButton", classNames, "kapi-actcol__dots")
    }),
    // A propósito se memoiza contra los VALORES de `classNames`, no contra el objeto. Agregar
    // `classNames` acá, que es lo que pide la regla, re-renderizaría todas las filas en cuanto una
    // app lo escriba inline —que es como se escribe—, y eso es justo lo que mide
    // `KapiTable.rowMemo.test.tsx`.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ver el comentario de arriba
    [
      classNames?.cell,
      classNames?.cellValue,
      classNames?.cellCopy,
      classNames?.cellSecondary,
      classNames?.expandButton,
      classNames?.rowActions,
      classNames?.rowMenuButton
    ]
  );

  /* ---- virtualización (motor compartido: useVirtualList) ---- */
  const rowKeys = useMemo(
    () => (autoHeight ? bodyRows.map((r) => claveDe(r) as VirtualKey) : undefined),
    [autoHeight, bodyRows, claveDe]
  );
  const virtualList = useVirtualList({
    enabled: virtual,
    count: bodyRows.length,
    scrollRef: ref,
    estimate: autoHeight ? estimatedRowHeight : (fixedRowHeight ?? DEFAULT_ROW_HEIGHT),
    measure: autoHeight,
    keys: rowKeys,
    overscan: VIRTUAL_BUFFER,
    fallbackViewHeight: DEFAULT_VIEW_HEIGHT
  });
  const { start, end, padTop, padBottom } = virtualList;
  const slice = bodyRows.slice(start, end);
  // Posición absoluta de la fila (para "Seleccionar fila N"): con paginación, suma las páginas previas.
  /*
   * El esqueleto ocupa el lugar de lo que VIENE, no un número fijo.
   *
   * Medido en una app real con 20 filas por página y la tabla en `fill`: el `tbody` pasaba de
   * 1240px con datos a 200px cargando. La tarjeta mantiene su alto —eso lo sostiene `fill`— pero
   * adentro el área se vacía, el scroll interno desaparece y vuelve, y al llegar los datos todo
   * salta. Se ve como «cinco filas grises y después la tabla entera».
   *
   * El `pageSize` es exactamente lo que la página va a dibujar, así que con él el alto antes y
   * después es el mismo. Sin paginado no hay forma de saberlo y queda el default chico.
   *
   * La última página trae menos: con el total conocido se dibujan sólo las que quedan.
   *
   * `??` y no `||`: `loadingRows={0}` es una opción con sentido —muestra el mensaje de carga en vez
   * del esqueleto— y con `||` el paginado se la comería.
   */
  const pageOffset = paging ? Math.max(0, paging.page - 1) * paging.pageSize : 0;
  const rowsLeft = paging ? paging.total - pageOffset : 0;
  const skeletonRowCount =
    loadingRows ??
    (paging && rowsLeft > 0 ? Math.min(paging.pageSize, rowsLeft) : paging?.pageSize) ??
    DEFAULT_LOADING_ROWS;

  const { cortaDerecha, cortaIzquierda, medirBordes } = useTableEdges(ref, visibleColumns);
  // Con desborde horizontal las celdas de datos parten líneas para entrar (ver `useFitColumns`).
  const fitColumns = useFitColumns(ref, !virtual, visibleColumns);

  const { onScroll: commitVirtualScroll } = virtualList;
  useLayoutEffect(() => {
    if (virtual) commitVirtualScroll();
  }, [virtual, maxHeight, commitVirtualScroll]);

  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    if (virtual) commitVirtualScroll();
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
  const exportBody = (source: KapiTableCsvOptions<T>["rows"]) =>
    (source === undefined ? sortedRows : typeof source === "function" ? source() : source).map((r) =>
      visibleColumns.map((c) =>
        c.csvValue ? c.csvValue(r) : c.copyValue ? c.copyValue(r) : readCell(r, c.key)
      )
    );
  const downloadCsv = () => {
    const header = visibleColumns.map(csvHeaderOf);
    const body = exportBody(csvOptions.rows);
    /* BOM: Excel abre el UTF-8 con acentos bien. */
    downloadBlob(
      new Blob([`\uFEFF${buildCsv(header, body, csvOptions.separator)}`], { type: "text/csv;charset=utf-8" }),
      csvFileName(csvOptions.fileName)
    );
  };
  const saveXlsx = async () => {
    const options: KapiTableXlsxOptions<T> = typeof exportXlsx === "object" ? exportXlsx : {};
    // Lo que se ve al apretar, no lo que haya cuando termine de cargar el módulo.
    const header = visibleColumns.map(csvHeaderOf);
    const body = exportBody(options.rows).map((line) => line.map(toXlsxValue));
    try {
      const { downloadXlsx } = await import("../../hooks/xlsxLogic");
      await downloadXlsx(options.fileName ?? "tabla", [
        { name: options.sheetName ?? "Datos", headerRows: 1, rows: [header, ...body] }
      ]);
    } catch (error) {
      if (!options.onError) throw error;
      options.onError(error);
    }
  };
  const cards = mobileCards !== false && !virtual;
  const narrow = useNarrowerThan(shellEl, CARDS_WIDTH, cards);

  const openRowMenu = (e: MouseEvent<HTMLButtonElement>, row: T) => {
    if (!rowMenu) return;
    const b = e.currentTarget.getBoundingClientRect();
    setRowMenuState({ x: b.right, y: b.bottom + 4, items: rowMenu(row) });
  };

  /* Handlers estables para las filas memoizadas: delegan en la versión del último render. */
  /* `onRowClick`, `rowMenu` y `onCopy` se llaman en un evento, nunca al dibujar: las filas reciben
     wrappers estables que leen la versión del último render, así un callback inline no las
     re-renderiza. Las render props (`actions`, `renderSubComponent`, `getRowProps`, `render` de
     columna) sí se comparan por identidad: su resultado puede depender del estado del padre. */
  const latestRowHandlers = useRef({
    activateRow,
    toggleExpanded,
    openRowMenu,
    onRowClick,
    onCopy,
    onRowNavigate
  });
  latestRowHandlers.current = { activateRow, toggleExpanded, openRowMenu, onRowClick, onCopy, onRowNavigate };
  /* Que haya `onRowNavigate` decide si el enlace intercepta el clic: es lo único que cambia la identidad. */
  const hasNavigate = onRowNavigate !== undefined;
  const rowHandlers = useMemo<RowHandlers<T, Id>>(
    () => ({
      activate: (id, shift) => latestRowHandlers.current.activateRow(id, shift),
      toggleExpanded: (id) => latestRowHandlers.current.toggleExpanded(id),
      openMenu: (e, row) => latestRowHandlers.current.openRowMenu(e, row),
      rowClick: (row, e) => latestRowHandlers.current.onRowClick?.(row, e),
      copy: (value) => latestRowHandlers.current.onCopy?.(value),
      navigate: hasNavigate ? (href, e) => latestRowHandlers.current.onRowNavigate?.(href, e) : null
    }),
    [hasNavigate]
  );
  const linkKey = getRowHref ? rowLinkKey(visibleColumns, linkColumn) : undefined;

  useRowKeyWarning("KapiTable", rows, claveDe, getRowKey ? "getRowKey" : `keyField ("${String(keyField)}")`);

  const { resizeHandle } = useColumnResize({
    tableRef,
    columns: visibleColumns,
    widths,
    onCommit: commitWidths,
    lefts,
    rights,
    offset: (selectable ? selectColWidth : 0) + (expandable ? EXPANDER_COL_WIDTH : 0),
    rightEnd,
    resizableColumns,
    resizeLabel: text.resizeColumn
  });

  const info = clientView ? clientView.info : serverPaging ? computePagination(serverPaging) : null;
  // Solo modo servidor: el cliente confirma su página acotada en el efecto de la paginación. Mientras
  // carga o sin total (el padre lo vacía al pedir otra página) no hay rango contra el que corregir:
  // avisar la página 1 no dejaría salir de ella.
  const pagePropOut =
    serverPaging && info && !loading && serverPaging.total > 0 && info.page !== serverPaging.page
      ? info.page
      : null;
  const onPageChangeRef = useRef(serverPaging?.onPageChange);
  onPageChangeRef.current = serverPaging?.onPageChange;
  // Página fuera de rango (cambió pageSize o el filtro): avisar al padre la página efectiva.
  useEffect(() => {
    if (pagePropOut !== null) onPageChangeRef.current?.(pagePropOut);
  }, [pagePropOut]);

  const skeletonRows = Array.from({ length: skeletonRowCount }, (_, row) => (
    <tr key={`sk-${row}`} className="kapi-table-skrow" aria-hidden>
      {selectable && (
        <td className="is-sticky kapi-cbcol" style={{ insetInlineStart: 0 }}>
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
          <KapiSkeleton width={28} height={14} radius={6} style={{ marginInlineStart: "auto" }} />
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
    rows: [...bodyRows],
    pagination: paging ? { page: paging.page, pageSize: paging.pageSize, total: paging.total } : null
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

  const footerRows = typeof footer === "function" ? footer(tableContext()) : footer;

  const toolbarContent = typeof toolbar === "function" ? toolbar(tableContext()) : toolbar;

  /* «Ordenar por» del modo tarjeta. Con selección va en la celda del «seleccionar todo» de la
     cabecera: en tarjeta esa celda era un renglón con un checkbox solo, debajo del orden. */
  // Sin columnas que ordenar no hay control: como nodo vacío abría un renglón de herramientas sin nada.
  const cardSort =
    cards && visibleColumns.some((column) => column.sortable) ? (
      <TableCardSort
        columns={visibleColumns}
        sort={activeSort}
        onSortChange={commitSort}
        text={text}
        slots={{
          root: slot(TABLE_SLOTS, "cardSort", classNames),
          label: slot(TABLE_SLOTS, "cardSortLabel", classNames),
          select: slot(TABLE_SLOTS, "cardSortSelect", classNames),
          direction: slot(TABLE_SLOTS, "cardSortDirection", classNames)
        }}
      />
    ) : null;

  const selectAll = selectable ? (
    <>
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
        <KapiMenuButton label={null} aria-label={text.selectMatching} variant="ghost" items={presetItems} />
      )}
    </>
  ) : null;
  /* Angosta y sin acoplar, lo de arriba de las tarjetas es UN renglón: el «seleccionar todo», el orden y las
     herramientas. Se mide, y no se dibuja dos veces con CSS: serían dos casillas con el mismo nombre. */
  const cardTools =
    cards && narrow && !toolsDock && (selectAll || cardSort) ? (
      <>
        {selectAll && <div className="kapi-cardselect kapi-cbcol">{selectAll}</div>}
        {cardSort}
      </>
    ) : null;

  // The floor of a filling table travels as a variable: the sheet owns the rule and its default.
  const fillFloor =
    fill && minHeight !== undefined
      ? ({ "--kapi-table-fill-min": lengthValue(minHeight) } as CSSProperties)
      : undefined;

  return (
    <div
      ref={shellRef}
      id={id}
      style={fillFloor === undefined ? style : { ...fillFloor, ...style }}
      {...slot(
        TABLE_SLOTS,
        "root",
        classNames,
        joinClasses(
          "kapi-table-shell",
          card && "kapi-table-shell--card",
          fill && "kapi-table-shell--fill",
          cards && "kapi-table-shell--cards",
          cards && mobileCards === "compact" && "kapi-table-shell--cards-compact",
          stale && "kapi-table-shell--stale",
          staleBar && "kapi-table-shell--busy",
          className
        )
      )}
      aria-busy={stale || loading || undefined}
    >
      {bulkActionsPlacement === "top" && bulkBar}
      <KapiTableToolbar
        dock={toolsDock}
        cardTools={cardTools}
        classNames={classNames}
        text={text}
        filterable={filterable}
        filter={activeFilter}
        busy={loading || stale}
        onFilterChange={commitFilter}
        visibleColumns={visibleColumns}
        manualFilter={manualFilter}
        filterDebounce={filterDebounce}
        filterColumnSelect={filterColumnSelect}
        shownCount={sortedRows.length}
        totalCount={rows.length}
        content={toolbarContent}
        toolbarActions={toolbarActions}
        isPending={tasks.isPending}
        context={tableContext}
        onRun={runAction}
        refresh={onRefresh ? refresh : undefined}
        refreshing={refreshing}
        onExportCsv={exportCsv ? downloadCsv : undefined}
        onExportXlsx={exportXlsx ? () => void saveXlsx() : undefined}
        columns={columns}
        columnToggle={columnToggle}
        columnPinning={columnPinning}
        visibility={visibility}
        onShownColumnsChange={commitShownColumns}
        pinned={pinned}
        onPinnedChange={commitPinned}
      />
      {dataset !== undefined && selectable && (
        <TableDatasetNotice
          classNames={classNames}
          dataset={dataset}
          notice={datasetNotice}
          shown={allIds.length}
          clearLabel={text.datasetClear}
          labels={text}
          locale={formatLocale}
        />
      )}
      {cards && !selectable && !cardTools && cardSort}
      {/* Siempre recorta (maxHeight por defecto, o `fill`), así que es una región con scroll: sin
          tabIndex un teclado no puede recorrerla cuando las filas no tienen nada enfocable. */}
      <div
        {...slot(
          TABLE_SLOTS,
          "scrollArea",
          classNames,
          joinClasses(
            tableWrapClass({ cortaDerecha, cortaIzquierda, rightEdge: hasActions || hasRightPins }),
            autoHeight && "is-virtual-auto"
          )
        )}
        ref={ref}
        tabIndex={0}
        style={fill || maxHeight === undefined ? undefined : { maxHeight }}
        onScroll={onScroll}
      >
        <table
          ref={tableRef}
          style={flexShare(visibleColumns)}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          {...slot(
            TABLE_SLOTS,
            "table",
            classNames,
            `kapi-table2${virtual ? (autoHeight ? " is-virtual-auto" : " is-virtual") : ""}${density === "card" ? " kapi-table2--card" : ""}${rowHover ? " kapi-table2--hover" : ""}${fitColumns ? " kapi-table2--fit" : ""}${cellWeight ? ` kapi-table2--weight-${cellWeight}` : ""}`
          )}
        >
          {caption != null && caption !== false && <caption className="kapi-sr-only">{caption}</caption>}
          <thead>
            <tr>
              {selectable && !cardTools && (
                <th
                  className={`is-sticky kapi-cbcol${hasPresets ? " kapi-cbcol--presets" : ""}`}
                  style={{ insetInlineStart: 0 }}
                >
                  {selectAll}
                  {cardSort}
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
                  aria-sort={ariaSortOf(c, activeSort)}
                  style={{
                    ...stickyInset(i, stickyLayout),
                    ...columnBoxStyle(c, "th", widths),
                    textAlign: c.align
                  }}
                >
                  {headerContent(c, activeSort, changeSort, text)}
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
            {loading && (skeletonRowCount > 0 ? skeletonRows : stateRow(colSpan, loadingContent, true))}
            {!loading && bodyRows.length === 0 && stateRow(colSpan, emptyContent)}
            {!loading && bodyRows.length > 0 && padTop > 0 && (
              <tr aria-hidden style={{ height: padTop }}>
                <td colSpan={colSpan} className="kapi-table-pad" />
              </tr>
            )}
            {!loading &&
              slice.map((r, i) => {
                // Un solo casteo, en el borde: con `keyField` la clave ES `T[K]`, y con
                // `getRowKey` el consumidor eligió calcularla, que es justo la salida que la prop da.
                const id = claveDe(r) as Id;
                const canSelect = isRowSelectable ? isRowSelectable(r) : true;
                const canExpand = expandable && (isRowExpandable?.(r) ?? true);
                const position = pageOffset + start + i + 1;
                return (
                  <TableRow<T, Id>
                    key={id as Key}
                    row={r}
                    id={id}
                    index={start + i}
                    compactCards={cards && mobileCards === "compact"}
                    selected={sel.has(id)}
                    selectLabel={
                      selectable ? rowSelectLabel(r, visibleColumns, position, text, rowLabel) : ""
                    }
                    open={canExpand && expanded.has(id)}
                    canExpand={canExpand}
                    canSelect={canSelect}
                    clickSelect={selectable && rowSelect && canSelect}
                    clickable={onRowClick !== undefined}
                    getRowProps={getRowProps}
                    rowTone={rowTone}
                    rangeSelect={rangeSelect}
                    selectable={selectable}
                    expandable={expandable}
                    rowHeight={virtual ? fixedRowHeight : undefined}
                    virtualIndex={autoHeight ? start + i : undefined}
                    columns={visibleColumns}
                    layout={stickyLayout}
                    widths={widths}
                    text={text}
                    hasActions={hasActions}
                    actions={actions}
                    hasRowMenu={rowMenu !== undefined && rowMenu(r).length > 0}
                    href={getRowHref?.(r)}
                    linkKey={linkKey}
                    renderSubComponent={renderSubComponent}
                    colSpan={colSpan}
                    handlers={rowHandlers}
                    slots={rowSlots}
                  />
                );
              })}
            {!loading && bodyRows.length > 0 && padBottom > 0 && (
              <tr aria-hidden style={{ height: padBottom }}>
                <td colSpan={colSpan} className="kapi-table-pad" />
              </tr>
            )}
          </tbody>
          {!loading && footerRows && footerRows.length > 0 && (
            <TableFooter<T>
              rows={footerRows}
              columns={visibleColumns}
              layout={stickyLayout}
              widths={widths}
              selectable={selectable}
              expandable={expandable}
              hasActions={hasActions}
            />
          )}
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
      {paging && info && (
        <KapiPaginationFooter
          {...slot(TABLE_SLOTS, "pagination", classNames)}
          as="div"
          info={info}
          pageSize={paging.pageSize}
          total={paging.total}
          loading={loading}
          onPageChange={paging.onPageChange}
          pageSizeOptions={paging.pageSizeOptions}
          onPageSizeChange={paging.onPageSizeChange}
          showEdges={paging.showEdges ?? true}
          variant={paging.variant ?? "range"}
          siblings={paging.siblings ?? (narrowPager ? 0 : 1)}
          labels={text}
        />
      )}
    </div>
  );
}

/** Clave del estado "ocupado" de Recargar (no choca con los ids de `toolbarActions`, que son del consumidor). */
const REFRESH_TASK = "\u0000refresh";
