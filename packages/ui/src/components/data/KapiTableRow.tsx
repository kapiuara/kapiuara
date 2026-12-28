/* Fila del body de KapiTable (selección, expansión, acciones y menú ⋯). */
import { memo, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, MoreHorizontal } from "lucide-react";
import {
  actColClass,
  bodyCell,
  cardTitleKey,
  cellLinkOf,
  followRowLink,
  rememberRowPointer,
  rowToneClass,
  rowClickFires,
  type KapiCellSlots,
  type StickyLayout
} from "./tableCells";
import { joinClasses } from "../rootProps";
import type { KapiSlotAttrs } from "../slotsLogic";
import type { KapiTableLabels } from "./tableLabels";
import type { KapiTableColumnWidths } from "./tableLogic";
import type { KapiTableColumn, KapiTableRowHooks } from "./tableTypes";
import { isRowActivationKey, mergeRowProps, type KapiTableRowAttributes } from "./rowClickLogic";
import { rowColSpans } from "./tableSpanLogic";

const INTERACTIVE = "button, a, input, select, textarea, label, [role=button]";

/**
 * Partes que le presta `KapiTable`, ya resueltas con `slot()`.
 *
 * Obligatorio y sin default, como `KapiCellSlots`: la fila es interna, y si el `data-slot` saliera
 * de acá dejaría de decir qué componente dibujó el elemento. Sin default, un dueño nuevo no puede
 * olvidarse el enhebrado: el compilador lo reclama.
 */
export type TableRowSlots = {
  /** Partes de cada celda copiable, para el renderer compartido. */
  cell: KapiCellSlots;
  /** El botón que abre la subfila. */
  expandButton: KapiSlotAttrs;
  /** La caja que alinea los controles de la columna de acciones. */
  rowActions: KapiSlotAttrs;
  /** El botón ⋯ que abre el menú de la fila. */
  rowMenuButton: KapiSlotAttrs;
};

export type RowHandlers<T, Id> = {
  activate: (id: Id, shift: boolean) => void;
  toggleExpanded: (id: Id) => void;
  openMenu: (e: MouseEvent<HTMLButtonElement>, row: T) => void;
  /** `onRowClick` del último render (sólo se llama con `clickable`). */
  rowClick: (row: T, e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void;
  /** `onCopy` del último render (el botón de copiar de una celda `copyable`). */
  copy: (value: unknown) => void;
  /** `onRowNavigate` del último render (el enlace de `getRowHref`); `null` si no hay. */
  navigate: ((href: string, event: MouseEvent<HTMLElement>) => void) | null;
};

type TableRowProps<T, Id> = {
  row: T;
  id: Id;
  /** Posición en las filas que se ven (ordenadas y filtradas), para `getRowProps`. */
  index: number;
  selected: boolean;
  /** Nombre accesible del checkbox de la fila. */
  selectLabel: string;
  open: boolean;
  canSelect: boolean;
  clickSelect: boolean;
  /** Hay `onRowClick`: la fila se abre con clic o Enter y manda sobre `clickSelect`. */
  clickable: boolean;
  getRowProps: ((row: T, index: number) => KapiTableRowAttributes) | undefined;
  /** Tono de la fila (`rowTone` de la tabla). */
  rowTone: KapiTableRowHooks<T>["rowTone"];
  rangeSelect: boolean;
  selectable: boolean;
  expandable: boolean;
  /** Esta fila se puede expandir (`isRowExpandable`): sin eso, la celda queda vacía. */
  canExpand: boolean;
  rowHeight: number | undefined;
  /** Tabla virtual de alto variable: índice que se mide (`data-vindex` en la fila y su subfila). */
  virtualIndex?: number | undefined;
  columns: ReadonlyArray<KapiTableColumn<T>>;
  /** `mobileCards="compact"`: la primera columna es el título si ninguna lo pide. */
  compactCards: boolean;
  layout: StickyLayout;
  widths: KapiTableColumnWidths;
  text: KapiTableLabels;
  hasActions: boolean;
  actions: ((row: T) => ReactNode) | undefined;
  /** La fila tiene ítems de `rowMenu`: botón ⋯ (los ítems se arman al abrirlo, con la versión del último render). */
  hasRowMenu: boolean;
  /** `getRowHref` de la fila: la celda principal lleva el enlace y la fila lo sigue. */
  href: string | undefined;
  /** Columna que lleva el enlace (`rowLinkKey`). */
  linkKey: string | undefined;
  renderSubComponent: ((row: T) => ReactNode) | undefined;
  colSpan: number;
  handlers: RowHandlers<T, Id>;
  /** Partes de `KapiTable` que dibuja la fila. */
  slots: TableRowSlots;
};

/**
 * Fila del body (más su subfila expandida). Memoizada: con props estables (handlers por ref, columnas
 * y labels memoizados) sólo se re-renderiza la fila cuyo dato, selección o expansión cambió, y al
 * scrollear la tabla virtual sólo se renderizan las filas que entran al rango.
 */
function TableRowImpl<T, Id>({
  row: r,
  id,
  index,
  selected,
  selectLabel,
  open,
  canSelect,
  clickSelect: clickSelectProp,
  clickable,
  getRowProps,
  rowTone,
  rangeSelect,
  selectable,
  expandable,
  canExpand,
  rowHeight,
  virtualIndex,
  columns,
  compactCards,
  layout,
  widths,
  text,
  hasActions,
  actions,
  hasRowMenu,
  href,
  linkKey,
  renderSubComponent,
  colSpan,
  handlers,
  slots
}: TableRowProps<T, Id>) {
  /* Con `onRowClick` el clic abre la fila y la selección queda en el checkbox: un mismo clic no puede
     abrir y tildar a la vez. */
  const clickSelect = clickSelectProp && !clickable;
  /* Sólo se calcula si alguna columna pide `colSpan`: una tabla común no paga un arreglo por fila. */
  const spans = columns.some((c) => c.colSpan) ? rowColSpans(columns, r) : undefined;
  const titleKey = cardTitleKey(columns, expandable || compactCards);
  const linked = href !== undefined;
  /* `onRowClick` manda; si no está, una fila con enlace lo sigue. En los dos casos, nunca al cerrar
     una selección de texto ni desde un menú portaleado (`rowClickFires`). */
  const onRowClick = clickable
    ? (e: MouseEvent<HTMLTableRowElement>) => {
        if (rowClickFires(e)) handlers.rowClick(r, e);
      }
    : linked && !clickSelect
      ? (e: MouseEvent<HTMLTableRowElement>) => {
          if (rowClickFires(e)) followRowLink(e);
        }
      : clickSelect
        ? (e: MouseEvent<HTMLTableRowElement>) => {
            if (!e.currentTarget.contains(e.target as Node)) return;
            if (!(e.target as Element).closest(INTERACTIVE)) handlers.activate(id, e.shiftKey);
          }
        : undefined;
  const onRowKeyDown = clickable
    ? (e: KeyboardEvent<HTMLTableRowElement>) => {
        const key = { key: e.key, target: e.target, currentTarget: e.currentTarget };
        if (!isRowActivationKey({ ...key, isComposing: e.nativeEvent.isComposing })) return;
        e.preventDefault();
        handlers.rowClick(r, e);
      }
    : undefined;
  /* evita que Shift+clic seleccione texto de la página */
  const onRowMouseDown = clickSelect
    ? (e: MouseEvent<HTMLTableRowElement>) => {
        if (rangeSelect && e.shiftKey) e.preventDefault();
      }
    : clickable || linked
      ? rememberRowPointer
      : undefined;
  const rowProps = mergeRowProps(getRowProps?.(r, index), {
    className:
      joinClasses(
        selected && "is-selected",
        clickSelect && "is-rowsel",
        clickable && "is-clickable",
        linked && "is-linked",
        rowToneClass(rowTone?.(r))
      ) || undefined,
    style: rowHeight !== undefined ? { height: rowHeight } : undefined,
    tabIndex: clickable ? 0 : undefined,
    onClick: onRowClick,
    onMouseDown: onRowMouseDown,
    onKeyDown: onRowKeyDown
  });
  return (
    <>
      <tr {...rowProps} data-vindex={virtualIndex}>
        {selectable && (
          <td className="is-sticky kapi-cbcol" style={{ insetInlineStart: 0 }}>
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
            {canExpand && (
              <button
                type="button"
                {...slots.expandButton}
                aria-label={text.expandRow}
                aria-expanded={open}
                onClick={() => handlers.toggleExpanded(id)}
              >
                {open ? (
                  <ChevronDown size={16} strokeWidth={2} />
                ) : (
                  <ChevronRight className="kapi-flip-rtl" size={16} strokeWidth={2} />
                )}
              </button>
            )}
          </td>
        )}
        {columns.map((c, i) =>
          spans?.[i] === 0
            ? null
            : bodyCell(
                c,
                i,
                r,
                layout,
                widths,
                text,
                handlers.copy,
                slots.cell,
                spans?.[i],
                c.key === linkKey ? cellLinkOf(href, handlers.navigate ?? undefined) : undefined,
                c.key === titleKey
              )
        )}
        {hasActions && (
          <td className={actColClass(layout)}>
            <div {...slots.rowActions}>
              {actions ? actions(r) : null}
              {hasRowMenu && (
                <button
                  type="button"
                  {...slots.rowMenuButton}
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
        <tr className="kapi-subrow" data-vindex={virtualIndex}>
          <td colSpan={colSpan}>{renderSubComponent(r)}</td>
        </tr>
      )}
    </>
  );
}

export const TableRow = memo(TableRowImpl) as typeof TableRowImpl;
