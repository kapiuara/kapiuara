/* Barra de herramientas de KapiTable: filtro, contenido propio, acciones async, recargar, CSV y el panel
   "Columnas" (mostrar y fijar). La tabla le pasa el estado; el panel abierto y su búsqueda viven acá. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Columns3, Download, FileSpreadsheet, Loader2, RefreshCw, Search } from "lucide-react";
import { usePlacement } from "../../hooks/usePlacement";
import { useDismiss } from "../../hooks/useDismiss";
import { useFocusReturn } from "../../hooks/useFocusReturn";
import { placementViewport } from "../../hooks/viewportInsetLogic";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { computedStyleOf, docOf, winOf } from "../../hooks/ownerDocument";
import { KapiChecklist, type KapiChecklistItem } from "../inputs/KapiChecklist";
import { KapiInput } from "../inputs/KapiInput";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiTableFilter } from "./KapiTableFilter";
import type { KapiTableLabels } from "./tableLabels";
import {
  COLUMNS_PANEL_ESTIMATE,
  COLUMNS_PANEL_PLACEMENT,
  columnsPanelMaxHeight,
  columnsPanelPosition,
  csvHeaderOf,
  type ColumnsPanelPosition,
  setSidePins,
  visibleColumnsOf,
  type KapiTableColumnPinning,
  type TableColumnPinningInput,
  type KapiTableColumnVisibility,
  type KapiTableFilterState
} from "./tableLogic";
import type {
  KapiTableAction,
  KapiTableActionHandler,
  KapiTableColumn,
  KapiTableContext,
  KapiTableClassNames,
  KapiTableKeyField
} from "./tableTypes";
import { slot } from "../slotsLogic";
import { TABLE_SLOTS } from "./tableSlots";

type KapiTableToolbarProps<T, K extends KapiTableKeyField<T>> = {
  /** `classNames` de la tabla: acá cuenta `toolbar`. */
  classNames?: KapiTableClassNames | undefined;
  text: KapiTableLabels;
  filterable: boolean;
  filter: KapiTableFilterState;
  /** The table is loading or refreshing: the search field shows its spinner. */
  busy?: boolean | undefined;
  onFilterChange: (next: KapiTableFilterState) => void;
  visibleColumns: ReadonlyArray<KapiTableColumn<T>>;
  manualFilter: boolean;
  filterDebounce: number;
  /** Selector de columna del buscador. */
  filterColumnSelect: boolean;
  /** Filas que pasan el filtro y filas totales, para el "N de M". */
  shownCount: number;
  totalCount: number;
  /** `toolbar` ya resuelto. */
  content: ReactNode;
  toolbarActions: readonly KapiTableAction<T, K>[] | undefined;
  isPending: (key: string) => boolean;
  /** Lo que la persona ve ahora (para `disabled` como función). */
  context: () => KapiTableContext<T, K>;
  onRun: (key: string, handler: KapiTableActionHandler<T, K>) => void;
  /** Recargar; sin ella no hay botón. */
  refresh: (() => void) | undefined;
  refreshing: boolean;
  /** Exportar CSV; sin ella no hay botón. */
  onExportCsv: (() => void) | undefined;
  onExportXlsx: (() => void) | undefined;
  columns: ReadonlyArray<KapiTableColumn<T>>;
  columnToggle: boolean;
  columnPinning: boolean;
  visibility: KapiTableColumnVisibility;
  onShownColumnsChange: (shown: string[]) => void;
  pinned: TableColumnPinningInput;
  onPinnedChange: (next: KapiTableColumnPinning) => void;
  /** Lugar de herramientas de un `KapiFilterBar` vecino: con él, la barra se dibuja ahí (portal). */
  dock?: HTMLElement | null | undefined;
  /** En tarjetas, el «seleccionar todo» y el orden: comparten el renglón de las herramientas. */
  cardTools?: ReactNode;
};

/* `null`, `undefined` y los booleanos no dibujan nada en React, así que tampoco abren la zona de
   herramientas: `toolbar={puedeEditar ? <KapiButton/> : null}` es la forma idiomática de no pasar
   contenido, y con un chequeo contra `undefined` dejaría un contenedor vacío con su padding encima
   de la tabla. Misma convención que `emptyMessage` y `loadingMessage`. */
const hasContent = (node: ReactNode) => node !== undefined && node !== null && typeof node !== "boolean";

export function KapiTableToolbar<T, K extends KapiTableKeyField<T>>({
  text,
  filterable,
  filter,
  onFilterChange,
  visibleColumns,
  manualFilter,
  filterDebounce,
  filterColumnSelect,
  busy,
  shownCount,
  totalCount,
  content,
  toolbarActions,
  isPending,
  context,
  onRun,
  refresh,
  refreshing,
  onExportCsv,
  onExportXlsx,
  columns,
  columnToggle,
  columnPinning,
  visibility,
  onShownColumnsChange,
  pinned,
  onPinnedChange,
  classNames,
  dock,
  cardTools
}: KapiTableToolbarProps<T, K>) {
  /* ---- panel "Columnas": buscador común a las listas, foco al abrir y al cerrar ---- */
  const [toggleOpen, setToggleOpen] = useState(false);
  const [columnsQuery, setColumnsQuery] = useState("");
  const columnsButtonRef = useRef<HTMLButtonElement>(null);
  const columnsPanelRef = useRef<HTMLDivElement>(null);
  const columnsWrapRef = useRef<HTMLDivElement>(null);
  const { restore: returnColumnsFocus } = useFocusReturn(toggleOpen, {
    container: columnsPanelRef,
    target: columnsButtonRef
  });
  const closeColumnsPanel = (returnFocus: boolean) => {
    setToggleOpen(false);
    setColumnsQuery("");
    if (returnFocus) returnColumnsFocus();
  };
  // Escape por la pila compartida, solo con el panel abierto: dentro de un modal cierra solo el panel
  // (con el foco donde esté; con el foco en el panel o el botón no llega a los ancestros de la app). El
  // clic afuera es del backdrop, que además se traga el clic.
  const onColumnsKeyDown = useDismiss(toggleOpen, {
    zones: [columnsWrapRef],
    outside: false,
    onDismiss: () => closeColumnsPanel(true)
  });
  /* Apila hasta tres listas: abre hacia el lado con más lugar (en el celular el botón suele quedar abajo)
     y recorta el alto a ese lugar para no salirse de la ventana. El lado sale del motor (alto estimado,
     sin medir: el real ya viene recortado). El panel se portalea a la raíz `.kapi` con `position:
     fixed` atado al borde del botón (`columnsPanelPosition`): absoluto dentro de la barra lo recortaba
     el `overflow` de una tarjeta o de un split, y abierto hacia arriba quedaba una franja blanca. */
  const { placement: columnsPlacement, maxHeight: columnsRoom } = usePlacement({
    open: toggleOpen,
    anchor: columnsButtonRef,
    floatingRef: columnsPanelRef,
    measure: false,
    estimate: COLUMNS_PANEL_ESTIMATE,
    ...COLUMNS_PANEL_PLACEMENT,
    hideUntilPlaced: false
  });
  const columnsSide = columnsPlacement?.side === "top" ? "top" : "bottom";
  // El alto se mide después de ubicar (antes del paint), nunca durante el render.
  const [columnsMaxHeight, setColumnsMaxHeight] = useState(560);
  const [columnsPosition, setColumnsPosition] = useState<ColumnsPanelPosition | null>(null);
  useLayoutEffect(() => {
    const side = columnsPlacement?.side;
    const button = columnsButtonRef.current;
    const r = side ? button?.getBoundingClientRect() : undefined;
    if (!side || !button || !r) return;
    // El piso de `columnsPanelMaxHeight` no entra con el teclado del celular abierto: manda el lugar que hay.
    const comfortable = columnsPanelMaxHeight(side, r, placementViewport(button).height);
    setColumnsMaxHeight(Math.min(comfortable, columnsRoom ?? comfortable));
    // La caja de `position: fixed` es la ventana sin sus barras de scroll (jsdom no tiene layout: 0).
    const root = docOf(button)?.documentElement;
    const view = winOf(button) ?? window;
    const box = {
      width: root?.clientWidth || view.innerWidth,
      height: root?.clientHeight || view.innerHeight
    };
    setColumnsPosition(columnsPanelPosition(side, r, box, computedStyleOf(button).direction === "rtl"));
  }, [columnsPlacement, columnsRoom]);
  const openColumnsPanel = () => setToggleOpen(true);
  // Raíz `.kapi` del botón (tema, densidad, dirección): ahí va el panel, fuera de todo overflow.
  const columnsRoot = toggleOpen ? resolveKapiRoot(columnsWrapRef.current) : null;
  useEffect(() => {
    if (toggleOpen) columnsPanelRef.current?.querySelector<HTMLElement>('input, [role="listbox"]')?.focus();
  }, [toggleOpen]);

  const hideableColumns = columns.filter((c) => c.hideable !== false);
  /* Más de 6 columnas: el panel suma un buscador común a sus listas. */
  const columnsSearchable = columns.length > 6;
  const columnChecklistItem = (c: KapiTableColumn<T>): KapiChecklistItem => ({
    id: c.key,
    label: c.label,
    text: csvHeaderOf(c)
  });
  /** El botón "Columnas" aparece si hay columnas para ocultar o si se pueden fijar. */
  const columnMenu = (columnToggle && hideableColumns.length > 0) || columnPinning;
  const hasActions = (toolbarActions?.length ?? 0) > 0;
  if (
    !filterable &&
    !hasContent(content) &&
    !hasActions &&
    !refresh &&
    !onExportCsv &&
    !onExportXlsx &&
    !columnMenu &&
    !hasContent(cardTools)
  )
    return null;

  const bar = (
    <div {...slot(TABLE_SLOTS, "toolbar", classNames, dock ? "kapi-tabletools--docked" : undefined)}>
      {filterable && (
        <KapiTableFilter
          value={filter}
          onChange={onFilterChange}
          columns={visibleColumns}
          columnSelect={filterColumnSelect}
          count={manualFilter ? undefined : { shown: shownCount, total: totalCount }}
          loadDelay={manualFilter ? filterDebounce : 0}
          loading={busy}
          labels={text}
        />
      )}
      {cardTools}
      {content}
      {toolbarActions?.map((action) => (
        <ToolbarAction
          key={action.id}
          action={action}
          busy={isPending(action.id)}
          disabled={
            typeof action.disabled === "function" ? action.disabled(context()) : action.disabled === true
          }
          onRun={(handler) => onRun(action.id, handler)}
          classNames={classNames}
        />
      ))}
      {refresh && (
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
          <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{text.refresh}</span>
        </button>
      )}
      {onExportCsv && (
        <button type="button" className="kapi-filterchip kapi-tabletools__chip--icon" onClick={onExportCsv}>
          <Download size={14} strokeWidth={2.2} />
          <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{text.exportCsv}</span>
        </button>
      )}
      {onExportXlsx && (
        <button type="button" className="kapi-filterchip kapi-tabletools__chip--icon" onClick={onExportXlsx}>
          <FileSpreadsheet size={14} strokeWidth={2.2} />
          <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{text.exportXlsx}</span>
        </button>
      )}
      {columnMenu && (
        <div ref={columnsWrapRef} className="kapi-dropdown" onKeyDown={onColumnsKeyDown}>
          <button
            ref={columnsButtonRef}
            type="button"
            className="kapi-filterchip kapi-tabletools__chip--icon"
            onClick={() => (toggleOpen ? closeColumnsPanel(false) : openColumnsPanel())}
            aria-haspopup="dialog"
            aria-expanded={toggleOpen}
          >
            <Columns3 size={14} strokeWidth={2.2} />
            <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{text.columns}</span>
            <ChevronDown
              size={14}
              strokeWidth={2.2}
              color="var(--kapi-muted-2)"
              {...slot(TABLE_SLOTS, "toolbarChevron", classNames)}
            />
          </button>
          {toggleOpen &&
            columnsRoot &&
            createPortal(
              <>
                <div
                  {...slot(TABLE_SLOTS, "columnsBackdrop", classNames)}
                  onClick={() => closeColumnsPanel(false)}
                />
                <div
                  ref={columnsPanelRef}
                  {...slot(
                    TABLE_SLOTS,
                    "columnsMenu",
                    classNames,
                    `kapi-menu kapi-dropdown__menu kapi-dropdown__menu--${columnsSide === "top" ? "up" : "down"} kapi-tabletools__columns`
                  )}
                  style={{
                    maxHeight: columnsMaxHeight,
                    position: "fixed",
                    ...columnsPosition
                  }}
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
                      onChange={onShownColumnsChange}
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
                        onChange={(keys) => onPinnedChange(setSidePins(pinned, side, keys))}
                        query={columnsQuery}
                        searchable={false}
                      />
                    ))}
                </div>
              </>,
              columnsRoot
            )}
        </div>
      )}
    </div>
  );
  return dock ? createPortal(bar, dock) : bar;
}

/** Un botón de `toolbarActions`: directo con `onAction`, desplegable con `items`. */
function ToolbarAction<T, K extends KapiTableKeyField<T>>({
  action,
  busy,
  disabled,
  onRun,
  classNames
}: {
  action: KapiTableAction<T, K>;
  busy: boolean;
  disabled: boolean;
  onRun: (handler: KapiTableActionHandler<T, K>) => void;
  classNames: KapiTableClassNames | undefined;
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
        <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{action.label}</span>
      </button>
    );
  }
  const menuItems: KapiMenuItem[] = items.map((item) =>
    "sep" in item || "header" in item
      ? item
      : {
          label: item.label,
          ...(item.icon !== undefined && { icon: item.icon }),
          ...(item.tone === "danger" && { tone: "danger" as const }),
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
        <span {...slot(TABLE_SLOTS, "toolbarLabel", classNames, "kapi-strong")}>{action.label}</span>
        <ChevronDown
          size={14}
          strokeWidth={2.2}
          color="var(--kapi-muted-2)"
          {...slot(TABLE_SLOTS, "toolbarChevron", classNames)}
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
