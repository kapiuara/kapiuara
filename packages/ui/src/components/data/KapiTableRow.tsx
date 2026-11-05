/* Fila del body de KapiTable (selección, expansión, acciones y menú ⋯). */
import { memo, type MouseEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, MoreHorizontal } from "lucide-react";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { actColClass, bodyCell, type StickyLayout } from "./tableCells";
import type { KapiTableLabels } from "./tableLabels";
import type { KapiTableColumnWidths } from "./tableLogic";
import type { KapiTableColumn } from "./tableTypes";

const INTERACTIVE = "button, a, input, select, textarea, label, [role=button]";

export type RowHandlers<T, Id> = {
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
        {columns.map((c, i) => bodyCell(c, i, r, layout, widths, text, onCopy))}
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

export const TableRow = memo(TableRowImpl) as typeof TableRowImpl;
