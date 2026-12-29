/*
 * Piezas de celda compartidas por KapiTable y KapiDataTable: caja y clases de columna, contenido con
 * copiar, encabezado ordenable, filas de estado y esqueleto. Sin estado ni dependencias pesadas, así
 * la tabla liviana no arrastra selección, menús, filtro ni paginación.
 */
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown, Copy, Loader2 } from "lucide-react";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { joinClasses } from "../rootProps";
import {
  columnText,
  isBoundedColumn,
  readCell,
  stickySideOf,
  type KapiTableColumnWidths,
  type KapiTableSortState
} from "./tableLogic";
import type { KapiTableLabels } from "./tableLabels";
import type { KapiTableCardSpot, KapiTableColumn } from "./tableTypes";
import { copyText } from "../inputs/copyLogic";
import type { KapiSlotAttrs } from "../slotsLogic";
import { winOf } from "../../hooks/ownerDocument";
import {
  pointerMoved,
  shouldFireRowClick,
  shouldInterceptRowLink,
  type RowPointerPoint
} from "./rowClickLogic";

/**
 * Partes de la celda que presta el componente público que dibuja la tabla, ya resueltas con
 * `slot()`.
 *
 * Es obligatorio y no tiene default a propósito: este renderer es interno y lo comparten dos
 * dueños públicos (`KapiTable`, vía `KapiTableRow`, y `KapiDataTable`). Si el `data-slot` saliera
 * de acá, los dos dirían lo mismo y el consumidor no sabría cuál componente dibujó el elemento;
 * si tuviera un default, un dueño nuevo se olvidaría de pasarlo y perdería `classNames` en
 * silencio. Sin default, el compilador lo reclama.
 */
export type KapiCellSlots = {
  /** El envoltorio de la celda copiable (`.kapi-cell`). */
  cell: KapiSlotAttrs;
  /** El contenido de la celda, al lado del botón de copiar. */
  value: KapiSlotAttrs;
  /** El botón de copiar el valor. */
  copy: KapiSlotAttrs;
  /** La segunda línea de la celda (`secondary` de la columna). */
  secondary: KapiSlotAttrs;
};

/**
 * Copia el valor de una celda y avisa SÓLO si el portapapeles lo aceptó.
 *
 * Antes avisaba siempre: la escritura salía sin esperar y el `onCopy` se disparaba fuera del `try`,
 * así que una app que muestra «¡Copiado!» en ese callback mentía cada vez que el portapapeles no
 * estaba o rechazaba —sin permiso, sin foco, dentro de un iframe—. Su JSDoc dice «se llama tras
 * copiar una celda», y ahora eso es cierto.
 *
 * Usa `copyText`, el mismo motor de `KapiCopyButton`: una sola implementación, y es la que resuelve
 * el portapapeles por el documento dueño (iframe o shadow DOM) a partir del botón.
 */
export const copyToClipboard = async (
  value: unknown,
  onCopy?: (value: unknown) => void,
  from?: Element | null
): Promise<void> => {
  if (await copyText(String(value), from)) onCopy?.(value);
};

/** Ancho de una columna `flex`: todo lo que sobra, o su parte si hay varias (`flexShare`). */
const FLEX_WIDTH = "var(--kapi-table-flex, 100%)";

/**
 * Lo que pone la tabla con varias columnas `flex`. Con 100% en cada una, el navegador le daba todo a la
 * primera y dejaba a las otras en su mínimo. Con una sola también se escribe: una tabla adentro de otra
 * heredaría la parte de la de afuera.
 */
export const flexShare = (columns: readonly { flex?: boolean | undefined }[]): CSSProperties | undefined => {
  const count = columns.filter((c) => c.flex).length;
  return count > 0 ? ({ "--kapi-table-flex": `${100 / count}%` } as CSSProperties) : undefined;
};

/** Caja de la columna: sin override reproduce el comportamiento original. */
export const columnBoxStyle = <T,>(
  c: KapiTableColumn<T>,
  kind: "th" | "td",
  widths: KapiTableColumnWidths
): CSSProperties => {
  const override = widths[c.key];
  if (override !== undefined) return { width: override, minWidth: override, maxWidth: override };
  if (kind === "th")
    return {
      width: c.flex ? FLEX_WIDTH : c.width,
      // Sin `minWidth`, varias columnas con `width` dejan a la `flex` en lo que mide su palabra más larga.
      minWidth: c.flex && c.minWidth !== undefined ? Math.max(c.width ?? 0, c.minWidth) : c.width,
      maxWidth: c.sticky ? c.width : undefined
    };
  return {
    width: c.sticky ? c.width : c.flex ? FLEX_WIDTH : undefined,
    maxWidth: c.sticky ? c.width : undefined
  };
};

/** Geometría de las columnas fijas, compartida por encabezado, filas y esqueleto (memoizada). */
export type StickyLayout = {
  /** `left` de cada columna fija a la izquierda (índice visible). */
  lefts: ReadonlyArray<number | undefined>;
  /** `right` de cada columna fija a la derecha (índice visible). */
  rights: ReadonlyArray<number | undefined>;
  /** Última fija a la izquierda: dibuja la sombra de ese borde. */
  lastLeft: number;
  /** Primera fija a la derecha: dibuja la sombra de ese borde (y Acciones deja de dibujarla). */
  firstRight: number;
};

/** Clase de alineación lógica (`is-align-end`). */
const alignClasses = (align: KapiTableColumn<unknown>["align"]) => (align ? `is-align-${align}` : undefined);

export const cellClass = <T,>(c: KapiTableColumn<T>, i: number, layout: StickyLayout) => {
  const side = stickySideOf(c.sticky);
  return joinClasses(
    side && "is-sticky",
    side === "right" && "is-sticky-right",
    side === "left" && i === layout.lastLeft && "is-sticky-last",
    side === "right" && i === layout.firstRight && "is-sticky-first-right",
    c.flex && "is-flex",
    c.shrink && "is-shrink",
    c.wrap && "is-wrap",
    c.tight && "is-tight",
    c.weight && `is-weight-${c.weight}`,
    alignClasses(c.align)
  );
};

// Lógicos: en LTR son `left`/`right`; en RTL las fijas "al inicio" quedan a la derecha, donde se dibujan.
export const stickyInset = (i: number, layout: StickyLayout): CSSProperties => ({
  insetInlineStart: layout.lefts[i],
  insetInlineEnd: layout.rights[i]
});

/** Clase de la celda de acciones: sin sombra propia cuando hay fijas a la derecha pegadas a ella. */
export const actColClass = (layout: StickyLayout) =>
  `kapi-actcol${layout.firstRight >= 0 ? " is-joined" : ""}`;

/** El enlace de la fila (`getRowHref`) que lleva la celda principal. */
export type CellLink = {
  href: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/** Lo que muestra la celda, antes de su enlace, su recorte y su segunda línea. */
const cellValueOf = <T,>(c: KapiTableColumn<T>, r: T): ReactNode =>
  c.render ? c.render(r) : (readCell(r, c.key) as ReactNode);

/** Un dato vacío: nada, o la raya con la que muchas columnas lo escriben. El cero no lo es. */
const isEmptyValue = (value: ReactNode): boolean =>
  value === null ||
  value === undefined ||
  typeof value === "boolean" ||
  (typeof value === "string" && /^\s*[-–—]?\s*$/.test(value));

/** Columna que encabeza la tarjeta: la que lo pide o, donde hace falta un título, la primera. */
export const cardTitleKey = (
  columns: ReadonlyArray<{ key: string; card?: KapiTableCardSpot | undefined }>,
  fallback: boolean
): string | undefined =>
  (
    columns.find((c) => c.card === "title") ??
    (fallback ? columns.find((c) => c.card !== "hidden") : undefined)
  )?.key;

export const renderCell = <T,>(
  c: KapiTableColumn<T>,
  r: T,
  value: ReactNode,
  text: Pick<KapiTableLabels, "copy">,
  onCopy: ((value: unknown) => void) | undefined,
  /** Partes del componente público dueño de la tabla. */
  slots: KapiCellSlots,
  /** Enlace de la fila, sólo en la celda principal. Envuelve el valor, no la segunda línea ni el copiar. */
  link?: CellLink
): ReactNode => {
  /* Un `<a href>` de verdad: Ctrl/Cmd/clic del medio abren otra pestaña sin JS, y el lector de
     pantalla lo anuncia como enlace. El clic simple lo puede tomar un router (`onRowNavigate`). */
  const crudo = link ? (
    <a className="kapi-rowlink" href={link.href} onClick={link.onClick}>
      {value}
    </a>
  ) : (
    value
  );
  /*
   * El envoltorio sólo aparece con `clamp`: una columna corta no paga un nodo extra por fila, que
   * en una tabla de 20 filas por 8 columnas no es gratis.
   *
   * El número va por variable CSS y no por `style.WebkitLineClamp` para que la regla viva en la
   * hoja, con su `display: -webkit-box` y su `overflow`, en vez de repartida entre JS y CSS.
   */
  const main =
    c.clamp === undefined ? (
      crudo
    ) : (
      <span className="kapi-cell-clamp" style={{ "--kapi-cell-lines": String(c.clamp) } as CSSProperties}>
        {crudo}
      </span>
    );
  /*
   * La segunda línea (`secondary`) envuelve sólo a la fila que la tiene: una fila sin ella no paga
   * el nodo, igual que con `clamp`. `kapi-cell-stack` es una clase plana, como `kapi-cell-clamp`;
   * la segunda línea sí es una parte (`cellSecondary`), para que una app la retoque.
   */
  const sub = c.secondary?.(r);
  const content =
    sub === null || sub === undefined || sub === false || sub === "" ? (
      main
    ) : (
      <span className="kapi-cell-stack">
        <span>{main}</span>
        <span {...slots.secondary}>{sub}</span>
      </span>
    );
  if (!c.copyable) return content;
  const copied = c.copyValue ? c.copyValue(r) : readCell(r, c.key);
  return (
    <span {...slots.cell}>
      <span {...slots.value}>{content}</span>
      <button
        type="button"
        {...slots.copy}
        aria-label={text.copy}
        onClick={(e) => {
          e.stopPropagation();
          void copyToClipboard(copied, onCopy, e.currentTarget);
        }}
      >
        <Copy size={13} strokeWidth={2} />
      </button>
    </span>
  );
};

export const sortIcon = (state: "asc" | "desc" | "none") =>
  state === "asc" ? (
    <ChevronUp size={13} strokeWidth={2.4} />
  ) : state === "desc" ? (
    <ChevronDown size={13} strokeWidth={2.4} />
  ) : (
    <ChevronsUpDown size={13} strokeWidth={2} />
  );
/** Dirección del orden de una columna (`"none"` si no es la ordenada). */
export const sortDirectionOf = <T,>(c: KapiTableColumn<T>, sort: KapiTableSortState | null) =>
  sort?.key === c.key ? sort.direction : "none";

/** `aria-sort` del encabezado: sólo en columnas ordenables. */
export const ariaSortOf = <T,>(
  c: KapiTableColumn<T>,
  sort: KapiTableSortState | null
): "ascending" | "descending" | "none" | undefined => {
  if (!c.sortable) return undefined;
  const dir = sortDirectionOf(c, sort);
  return dir === "none" ? "none" : dir === "asc" ? "ascending" : "descending";
};

/** Contenido del encabezado: la etiqueta, o un botón que ordena si la columna es `sortable`. */
export const headerContent = <T,>(
  c: KapiTableColumn<T>,
  sort: KapiTableSortState | null,
  onSort: (key: string) => void,
  text: Pick<KapiTableLabels, "sortBy">
): ReactNode => {
  if (!c.sortable) return c.label;
  const dir = sortDirectionOf(c, sort);
  return (
    <button
      type="button"
      className={`kapi-thsort${dir !== "none" ? " is-active" : ""}`}
      onClick={() => onSort(c.key)}
      title={columnText(c) === undefined ? undefined : `${text.sortBy} ${columnText(c)}`}
    >
      <span>{c.label}</span>
      {sortIcon(dir)}
    </button>
  );
};

/** Fila que ocupa todo el ancho para "sin resultados" o la carga con spinner. */
export const stateRow = (colSpan: number, content: ReactNode, loading = false) => (
  <tr className="kapi-table-staterow">
    <td colSpan={colSpan} className="kapi-table-state">
      {loading && <Loader2 size={16} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />}
      <span>{content}</span>
    </td>
  </tr>
);

/** Bar widths (px) cycled across fixed-width columns so skeleton rows don't look uniform. */
const SKELETON_WIDTHS = [96, 72, 84, 60];

/** Barra de esqueleto de una celda: ancho variable por fila y columna, acotado al de la columna. */
export const skeletonBar = <T,>(c: KapiTableColumn<T>, i: number, row: number) => {
  const width = c.flex
    ? `${[70, 55, 80][row % 3]}%`
    : Math.max(
        32,
        Math.min(SKELETON_WIDTHS[(i + row) % SKELETON_WIDTHS.length] ?? 72, (c.width ?? 120) - 36)
      );
  return <KapiSkeleton inline width={width} height={12} radius={6} />;
};

/** Nivel de sangría de la celda (`indent` de la columna), acotado a un entero ≥ 0. */
const indentLevel = <T,>(c: KapiTableColumn<T>, row: T): number => {
  const level = c.indent?.(row) ?? 0;
  return Number.isFinite(level) ? Math.max(0, Math.floor(level)) : 0;
};

/** Clase del tono de la fila (`rowTone`). */
export const rowToneClass = (tone: string | undefined) => (tone ? `kapi-row--${tone}` : undefined);

/** Celda de datos de una fila: clases y caja de la columna, offset fijo, etiqueta para tarjetas y copiar. */
export const bodyCell = <T,>(
  c: KapiTableColumn<T>,
  i: number,
  row: T,
  layout: StickyLayout,
  widths: KapiTableColumnWidths,
  text: Pick<KapiTableLabels, "copy">,
  onCopy: ((value: unknown) => void) | undefined,
  /** Partes del componente público dueño de la tabla. */
  slots: KapiCellSlots,
  /** Columnas que ocupa la celda (`rowColSpans`); sin él, una. */
  colSpan?: number,
  /** Enlace de la fila (`getRowHref`), sólo en la celda principal. */
  link?: CellLink,
  /** Título de la tarjeta (`cardTitleKey`): va arriba, sin rótulo, con la casilla, las acciones y el chevron. */
  cardHead = false
) => {
  const indent = indentLevel(c, row);
  const value = cellValueOf(c, row);
  const spot = cardHead || c.card === "title" ? undefined : c.card;
  return (
    <td
      key={c.key}
      data-col={c.key}
      colSpan={colSpan !== undefined && colSpan > 1 ? colSpan : undefined}
      className={joinClasses(
        cellClass(c, i, layout),
        isBoundedColumn(c, widths) && "is-bounded",
        cardHead && "kapi-cardhead",
        spot && `is-card-${spot}`,
        isEmptyValue(value) && isEmptyValue(c.secondary?.(row)) && "is-empty",
        indent > 0 && "is-indented"
      )}
      style={{
        ...stickyInset(i, layout),
        ...columnBoxStyle(c, "td", widths),
        textAlign: c.align,
        ...(indent > 0 && ({ "--kapi-cell-indent": indent } as CSSProperties)),
        ...(c.cardOrder !== undefined && ({ "--kapi-card-order": c.cardOrder } as CSSProperties))
      }}
      data-label={columnText(c)}
    >
      {renderCell(c, row, value, text, onCopy, slots, link)}
    </td>
  );
};

/* ---- Fila con enlace (`getRowHref`) y clic que no es arrastre: compartido por KapiTable y KapiDataTable ---- */

/** Dónde se apretó el botón en cada fila, para saber si el clic cierra un arrastre. */
const rowPointerDown = new WeakMap<Element, RowPointerPoint>();

/** `onMouseDown` de la fila: recuerda dónde empezó el gesto. */
export const rememberRowPointer = (e: MouseEvent<HTMLElement>) => {
  rowPointerDown.set(e.currentTarget, { x: e.clientX, y: e.clientY });
};

/** ¿El clic de la fila cierra un arrastre (por ejemplo, seleccionar un documento para copiarlo)? */
export const rowClickWasDrag = (e: MouseEvent<HTMLElement>): boolean =>
  pointerMoved(rowPointerDown.get(e.currentTarget), { x: e.clientX, y: e.clientY });

/** ¿El clic en la fila la abre? `shouldFireRowClick` con la selección y el arrastre del evento. */
export const rowClickFires = (e: MouseEvent<HTMLElement>): boolean =>
  shouldFireRowClick(
    e.target,
    e.currentTarget,
    winOf(e.currentTarget)?.getSelection() ?? null,
    rowClickWasDrag(e)
  );

/** El enlace de la celda principal: el clic simple va a `onRowNavigate` si la app lo dio. */
export const cellLinkOf = (
  href: string | undefined,
  onRowNavigate: ((href: string, event: MouseEvent<HTMLElement>) => void) | undefined
): CellLink | undefined =>
  href === undefined
    ? undefined
    : {
        href,
        onClick: (e) => {
          if (!shouldInterceptRowLink(e, onRowNavigate !== undefined)) return;
          e.preventDefault();
          onRowNavigate?.(href, e);
        }
      };

/**
 * Clic en una fila con enlace y sin `onRowClick`: lo sigue el enlace de su celda principal, así
 * navega igual que el enlace (con `onRowNavigate` si está). Sólo el clic izquierdo simple: con
 * modificadores, la pestaña nueva se pide sobre el enlace mismo.
 */
export const followRowLink = (e: MouseEvent<HTMLElement>) => {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.currentTarget.querySelector<HTMLAnchorElement>("a.kapi-rowlink")?.click();
};
