/* Redimensionado de columnas de KapiTable: tirador accesible (puntero y teclado), borrador pintado en el
   DOM por frame mientras se arrastra y un solo commit al soltar. */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject
} from "react";
import { rafThrottle } from "../../hooks/rafThrottle";
import {
  clampColumnWidth,
  columnText,
  DEFAULT_MIN_COLUMN_WIDTH,
  resizeColumn,
  RESIZE_KEY_STEP,
  type KapiTableColumnWidths
} from "./tableLogic";
import {
  draftStickyLefts,
  draftStickyRights,
  endResizeDrag,
  moveResizeDrag,
  needsDraftLeftPaint,
  startResizeDrag,
  type ResizeDrag
} from "./tableResizeLogic";
import type { KapiTableColumn } from "./tableTypes";
import { directionOf, logicalKeyOf } from "../../hooks/directionLogic";
import { layoutSizeOf } from "../../hooks/layoutSize";

/** Escapa una key de columna para usarla en un selector de atributo. */
const cssEscape = (value: string): string =>
  typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/["\\]/g, "\\$&");

type ColumnResizeInput<T> = {
  /** La tabla (para medir los encabezados y pintar el borrador). */
  tableRef: RefObject<HTMLTableElement | null>;
  /** Columnas visibles, en orden. */
  columns: ReadonlyArray<KapiTableColumn<T>>;
  /** Anchos confirmados. */
  widths: KapiTableColumnWidths;
  /** Confirma los anchos nuevos (al soltar o con el teclado). */
  onCommit: (next: KapiTableColumnWidths) => void;
  /** `left` de las fijas a la izquierda y `right` de las fijas a la derecha. */
  lefts: ReadonlyArray<number | undefined>;
  rights: ReadonlyArray<number | undefined>;
  /** Ancho de las columnas propias antes de la primera (checkbox, expandir). */
  offset: number;
  /** Ancho medido de la columna de acciones (donde arrancan las fijas a la derecha). */
  rightEnd: number;
  /** Default de `resizable` para las columnas que no lo dicen. */
  resizableColumns: boolean;
  /** Nombre accesible del tirador ("Redimensionar columna"). */
  resizeLabel: string;
};

export const useColumnResize = <T,>({
  tableRef,
  columns,
  widths,
  onCommit,
  lefts,
  rights,
  offset,
  rightEnd,
  resizableColumns,
  resizeLabel
}: ColumnResizeInput<T>): { resizeHandle: (c: KapiTableColumn<T>) => ReactNode } => {
  const drag = useRef<ResizeDrag | null>(null);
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
      const width = handle.parentElement ? layoutSizeOf(handle.parentElement).width : 0;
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
  }, [tableRef]);
  useLayoutEffect(measureColumns, [measureColumns, columns, widths]);

  /*
   * Arrastre: el ancho borrador se pinta directo en el DOM (celdas de la columna + `left` de las
   * sticky) a lo sumo una vez por frame, sin re-renderizar filas. El estado `widths` y
   * `onColumnWidthsChange` se confirman una sola vez al soltar; al cancelar se restaura el estilo.
   */
  const resizeCtx = useRef({ columns, widths, lefts, rights, offset: 0, rightEnd: 0 });
  resizeCtx.current = {
    columns,
    widths,
    lefts,
    rights,
    offset,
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
      const draftLefts = draftStickyLefts(ctx.columns, ctx.widths, d.key, d.width, ctx.offset);
      const draftRights = draftStickyRights(ctx.columns, ctx.widths, d.key, d.width, ctx.rightEnd);
      ctx.columns.forEach((c, i) => {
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
            if (left !== undefined) cell.style.insetInlineStart = `${left}px`;
            const right = draftRights[i];
            if (right !== undefined) cell.style.insetInlineEnd = `${right}px`;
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
    const startWidth = th ? layoutSizeOf(th).width : (c.width ?? 120);
    drag.current = startResizeDrag(
      c.key,
      e.clientX,
      startWidth,
      minOf(c),
      directionOf(e.currentTarget) === "rtl"
    );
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
    if (next) onCommit(next);
  };

  const keyResize = (e: KeyboardEvent<HTMLDivElement>, c: KapiTableColumn<T>) => {
    const key = logicalKeyOf(e);
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    e.preventDefault();
    const th = e.currentTarget.parentElement;
    const current = widths[c.key] ?? (th ? layoutSizeOf(th).width : (c.width ?? 120));
    const delta = key === "ArrowRight" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP;
    onCommit(resizeColumn(widths, c.key, current, delta, minOf(c)));
  };

  const resizeHandle = (c: KapiTableColumn<T>): ReactNode => {
    if (!isResizable(c)) return null;
    const text = columnText(c);
    const label = text === undefined ? "" : ` ${text}`;
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`${resizeLabel}${label}`}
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

  return { resizeHandle };
};
