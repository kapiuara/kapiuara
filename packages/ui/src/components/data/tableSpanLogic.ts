/*
 * Celdas que ocupan varias columnas en `KapiTable`, sin DOM: cuántas columnas ocupa cada celda de
 * una fila de datos (`colSpan` de la columna) y dónde cae cada celda del pie (`footer`).
 */
import { stickySideOf, type KapiTableSticky } from "./tableLogic";
import type { KapiTableFooterCell } from "./tableTypes";

/** Lo mínimo que mira `rowColSpans` de una columna. */
type SpanColumn<T> = {
  key: string;
  sticky?: KapiTableSticky | undefined;
  colSpan?: ((row: T) => number | undefined) | undefined;
};

/** Entero >= 1, o `1` si lo recibido no es un número usable. */
const wholeSpan = (value: number | undefined): number =>
  value !== undefined && Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;

/**
 * Cuántas columnas ocupa la celda de cada columna visible en una fila: `1` es una celda común, `n > 1`
 * es la celda que se expande y `0` es una columna tapada por la de su izquierda (no se dibuja).
 *
 * Una columna FIJADA nunca se expande ni queda tapada: su `left`/`right` se calcula suponiendo una
 * celda por columna, así que un span que la cruzara la dejaría desalineada de su encabezado. El span
 * corta antes de la primera fijada que encuentra.
 */
export const rowColSpans = <T>(columns: ReadonlyArray<SpanColumn<T>>, row: T): number[] => {
  const spans = columns.map(() => 1);
  for (let i = 0; i < columns.length;) {
    const column = columns[i]!;
    const wanted = wholeSpan(column.colSpan?.(row));
    if (wanted === 1 || stickySideOf(column.sticky)) {
      i += 1;
      continue;
    }
    let span = 1;
    while (span < wanted && i + span < columns.length && !stickySideOf(columns[i + span]!.sticky)) span += 1;
    spans[i] = span;
    for (let k = 1; k < span; k += 1) spans[i + k] = 0;
    i += span;
  }
  return spans;
};

/** Un tramo del pie: la celda (o `null` = relleno vacío), la columna visible donde empieza y cuántas ocupa. */
export type FooterSlot = { start: number; span: number; cell: KapiTableFooterCell | null };

/**
 * Reparte las celdas de una fila del pie entre las columnas visibles, de izquierda a derecha.
 *
 * - Una celda sin `column` empieza donde terminó la anterior; con `column`, en esa columna, y el hueco
 *   que queda antes se rellena. Así el total sigue bajo su columna aunque el usuario oculte otras.
 * - Una celda anclada a una columna que no está visible se omite: no hay dónde ponerla.
 * - Nunca se superponen (una celda que apunta antes del cursor empieza en el cursor) ni se pasan del
 *   borde (el span se acota; lo que sobra después del último casillero se descarta).
 * - Lo que no cubre ninguna celda se rellena, así la fila siempre suma todas las columnas.
 */
export const layoutFooterRow = (
  cells: ReadonlyArray<KapiTableFooterCell>,
  columnKeys: ReadonlyArray<string>
): FooterSlot[] => {
  const total = columnKeys.length;
  const slots: FooterSlot[] = [];
  let cursor = 0;
  for (const cell of cells) {
    if (cursor >= total) break;
    let start = cursor;
    if (cell.column !== undefined) {
      const at = columnKeys.indexOf(cell.column);
      if (at < 0) continue;
      start = Math.max(at, cursor);
    }
    if (start > cursor) slots.push({ start: cursor, span: start - cursor, cell: null });
    const span = Math.min(wholeSpan(cell.colSpan), total - start);
    slots.push({ start, span, cell });
    cursor = start + span;
  }
  if (cursor < total) slots.push({ start: cursor, span: total - cursor, cell: null });
  return slots;
};
