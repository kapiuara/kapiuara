/* Pie de KapiTable (`footer`): filas de totales dentro de un `<tfoot>`, repartidas sobre las columnas visibles. */
import type { CSSProperties } from "react";
import {
  actColClass,
  cellClass,
  columnAlign,
  columnBoxStyle,
  stickyInset,
  type StickyLayout
} from "./tableCells";
import type { KapiTableColumnWidths } from "./tableLogic";
import { layoutFooterRow } from "./tableSpanLogic";
import type { KapiTableColumn, KapiTableFooterRow } from "./tableTypes";
import { joinClasses } from "../rootProps";

type TableFooterProps<T> = {
  rows: ReadonlyArray<KapiTableFooterRow>;
  columns: ReadonlyArray<KapiTableColumn<T>>;
  layout: StickyLayout;
  widths: KapiTableColumnWidths;
  /** La tabla tiene columna de checkboxes: el pie le deja su hueco (fijo, como en el cuerpo). */
  selectable: boolean;
  /** La tabla tiene columna del expansor. */
  expandable: boolean;
  /** La tabla tiene columna de acciones. */
  hasActions: boolean;
};

/**
 * Las columnas de checkboxes, expansor y acciones no llevan celdas propias en el pie: se rellenan con
 * una celda vacía para que las cifras queden bajo su columna. Las columnas visibles que ninguna celda
 * cubre también se rellenan, de a una, para que una fijada conserve su celda (y su opacidad).
 */
export function TableFooter<T>({
  rows,
  columns,
  layout,
  widths,
  selectable,
  expandable,
  hasActions
}: TableFooterProps<T>) {
  const keys = columns.map((c) => c.key);
  return (
    <tfoot>
      {rows.map((cells, rowIndex) => (
        <tr key={rowIndex}>
          {selectable && <td className="is-sticky kapi-cbcol" style={{ insetInlineStart: 0 }} />}
          {expandable && <td className="kapi-expandcol" />}
          {layoutFooterRow(cells, keys).flatMap((slot) => {
            const first = columns[slot.start]!;
            if (!slot.cell) {
              return columns.slice(slot.start, slot.start + slot.span).map((c, k) => {
                const i = slot.start + k;
                return (
                  <td
                    key={c.key}
                    className={cellClass(c, i, layout)}
                    style={{ ...stickyInset(i, layout), ...columnBoxStyle(c, "td", widths) }}
                  />
                );
              });
            }
            const { cell, start, span } = slot;
            const align = columnAlign(cell.align ?? first.align);
            /* Una celda de una sola columna hereda su geometría (fija, ancho); la que cruza varias no. */
            const single = span === 1;
            const style: CSSProperties = {
              ...(single ? { ...stickyInset(start, layout), ...columnBoxStyle(first, "td", widths) } : {}),
              textAlign: align
            };
            const className = single
              ? cellClass({ ...first, align: cell.align ?? first.align }, start, layout)
              : joinClasses(align && `is-align-${align}`);
            const key = `${start}:${span}`;
            const colSpan = single ? undefined : span;
            return [
              cell.header ? (
                <th key={key} scope="row" colSpan={colSpan} className={className} style={style}>
                  {cell.content}
                </th>
              ) : (
                <td key={key} colSpan={colSpan} className={className} style={style}>
                  {cell.content}
                </td>
              )
            ];
          })}
          {hasActions && <td className={actColClass(layout)} />}
        </tr>
      ))}
    </tfoot>
  );
}
