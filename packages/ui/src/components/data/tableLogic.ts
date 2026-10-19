// Lógica pura de CapyTable (sin React): se testea acá, no en el markup.

/** Ancho de la columna de checkboxes (px). Las columnas sticky arrancan después de ésta. */
export const CHECKBOX_COL_WIDTH = 46;
/** Ancho de la columna del expansor de fila (px). Las columnas sticky arrancan después de ésta. */
export const EXPANDER_COL_WIDTH = 44;
/** Ancho asumido para una columna sticky sin `width`. */
export const DEFAULT_STICKY_WIDTH = 170;
/** Filas extra renderizadas arriba/abajo del viewport al virtualizar. */
export const VIRTUAL_BUFFER = 6;

/* ---------- Sticky ---------- */

export type StickyColumnInfo = { sticky?: boolean; width?: number };

/**
 * `left` acumulado de cada columna sticky (las no-sticky devuelven `undefined`).
 * Arranca en `startOffset` (46 si hay columna de checkboxes, 0 si no).
 */
export const computeStickyOffsets = (
  columns: ReadonlyArray<StickyColumnInfo>,
  startOffset = 0,
  defaultWidth = DEFAULT_STICKY_WIDTH
): Array<number | undefined> => {
  let acc = startOffset;
  return columns.map((c) => {
    if (!c.sticky) return undefined;
    const left = acc;
    acc += c.width || defaultWidth;
    return left;
  });
};

/**
 * Índice de la última columna sticky en orden visible (o -1 si no hay ninguna). Sólo esa columna
 * dibuja la sombra del borde sticky↔scroll: las fijas del medio no, así no se apilan sombras.
 */
export const lastStickyIndex = (columns: ReadonlyArray<{ sticky?: boolean }>): number => {
  let last = -1;
  columns.forEach((c, i) => {
    if (c.sticky) last = i;
  });
  return last;
};

/* ---------- Virtualización ---------- */

export type VisibleRangeInput = {
  total: number;
  rowHeight: number;
  scrollTop: number;
  viewHeight: number;
  buffer?: number;
};

export type VisibleRange = { start: number; end: number; padTop: number; padBottom: number };

/** Rango de filas a renderizar (altura fija) + el relleno que conserva el alto total. */
export const computeVisibleRange = ({
  total,
  rowHeight,
  scrollTop,
  viewHeight,
  buffer = VIRTUAL_BUFFER
}: VisibleRangeInput): VisibleRange => {
  if (total <= 0 || rowHeight <= 0) return { start: 0, end: Math.max(0, total), padTop: 0, padBottom: 0 };
  const start = Math.min(total, Math.max(0, Math.floor(scrollTop / rowHeight) - buffer));
  const visible = Math.ceil(viewHeight / rowHeight) + buffer * 2;
  const end = Math.min(total, start + visible);
  return { start, end, padTop: start * rowHeight, padBottom: (total - end) * rowHeight };
};

/** Lo que la tabla virtual guarda del scroll: posición y alto visible. */
export type ScrollWindow = { scrollTop: number; viewHeight: number };

/**
 * Próximo estado de scroll de la tabla virtual: devuelve `prev` (misma referencia) mientras el rango
 * de filas no cambie, así el `setState` funcional se saltea y el scroll dentro de una fila no
 * re-renderiza. Sólo cuando entra o sale una fila devuelve `next`.
 */
export const nextScrollWindow = (
  prev: ScrollWindow,
  next: ScrollWindow,
  { total, rowHeight, buffer }: { total: number; rowHeight: number; buffer?: number }
): ScrollWindow => {
  const a = computeVisibleRange({ total, rowHeight, buffer, ...prev });
  const b = computeVisibleRange({ total, rowHeight, buffer, ...next });
  return a.start === b.start && a.end === b.end ? prev : next;
};

/* ---------- Paginación ---------- */

export type PaginationInput = { page: number; pageSize: number; total: number };
export type PaginationInfo = {
  totalPages: number;
  from: number;
  to: number;
  canPrev: boolean;
  canNext: boolean;
  page: number;
};

/** Datos del footer de paginación (páginas desde 1). La página se acota al rango válido. */
export const computePagination = ({ page, pageSize, total }: PaginationInput): PaginationInfo => {
  const size = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / size));
  const clamped = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (clamped - 1) * size + 1;
  const to = Math.min(total, clamped * size);
  return { totalPages, from, to, canPrev: clamped > 1, canNext: clamped < totalPages, page: clamped };
};

/* ---------- Sorting ---------- */

export type SortDirection = "asc" | "desc";
export type SortState = { key: string; direction: SortDirection };
export type SortValue = string | number | boolean | Date | null | undefined;

const isNullish = (v: SortValue): v is null | undefined =>
  v === null ||
  v === undefined ||
  (typeof v === "number" && Number.isNaN(v)) ||
  (v instanceof Date && Number.isNaN(v.getTime()));

const toComparable = (v: Exclude<SortValue, null | undefined>): number | string => {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "boolean") return v ? 1 : 0;
  return v;
};

/**
 * Comparador ascendente. Números y fechas numéricamente; textos con orden natural
 * ("a2" < "a10") sin distinguir mayúsculas/acentos; tipos mezclados como texto.
 * Los vacíos (null/undefined/NaN) van al final; con `direction: "desc"` se invierte el
 * orden de los valores pero los vacíos siguen al final.
 */
export const compareSortValues = (a: SortValue, b: SortValue, direction: SortDirection = "asc"): number => {
  const an = isNullish(a);
  const bn = isNullish(b);
  if (an || bn) return an && bn ? 0 : an ? 1 : -1;
  const x = toComparable(a as Exclude<SortValue, null | undefined>);
  const y = toComparable(b as Exclude<SortValue, null | undefined>);
  let r: number;
  if (typeof x === "number" && typeof y === "number") r = x - y;
  else r = String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
  return direction === "desc" ? -r : r;
};

/** Ordena sin mutar y de forma estable (empates conservan el orden original). */
export const sortRows = <R>(
  rows: ReadonlyArray<R>,
  getValue: (row: R) => SortValue,
  direction: SortDirection
): R[] =>
  rows
    .map((row, index) => ({ row, index, value: getValue(row) }))
    .sort((p, q) => compareSortValues(p.value, q.value, direction) || p.index - q.index)
    .map((p) => p.row);

/** Ciclo del click en un header: sin orden → asc → desc → sin orden. Otra columna arranca en asc. */
export const nextSortState = (current: SortState | null | undefined, key: string): SortState | null => {
  if (!current || current.key !== key) return { key, direction: "asc" };
  return current.direction === "asc" ? { key, direction: "desc" } : null;
};

/* ---------- Selección ---------- */

export type SelectionState = "none" | "some" | "all";

/** Estado del checkbox de header según cuántas de las filas visibles están elegidas. */
export const selectionState = <K>(rowIds: ReadonlyArray<K>, selected: ReadonlySet<K>): SelectionState => {
  if (rowIds.length === 0) return "none";
  let count = 0;
  for (const id of rowIds) if (selected.has(id)) count += 1;
  if (count === 0) return "none";
  return count === rowIds.length ? "all" : "some";
};

/** Alterna un id sin mutar. */
export const toggleId = <K>(selected: ReadonlySet<K>, id: K): Set<K> => {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
};

/**
 * "Seleccionar todo": si ya están todas, las quita; si no (ninguna o parcial), las suma.
 * Los ids elegidos que no están en `rowIds` se conservan.
 */
export const toggleAllIds = <K>(selected: ReadonlySet<K>, rowIds: ReadonlyArray<K>): Set<K> => {
  const next = new Set(selected);
  if (selectionState(rowIds, selected) === "all") rowIds.forEach((id) => next.delete(id));
  else rowIds.forEach((id) => next.add(id));
  return next;
};

/**
 * Tramo inclusivo de `ids` entre `anchorId` y `targetId` (sin importar el orden).
 * Devuelve `[]` si alguno de los dos no está en `ids`.
 */
export const rangeBetween = <K>(ids: ReadonlyArray<K>, anchorId: K, targetId: K): K[] => {
  const a = ids.indexOf(anchorId);
  const b = ids.indexOf(targetId);
  if (a === -1 || b === -1) return [];
  return ids.slice(Math.min(a, b), Math.max(a, b) + 1);
};

/** Suma (`select`) o quita el tramo `rangeIds` de la selección, sin mutar. Respeta los ids fuera del tramo. */
export const applyRangeSelection = <K>(
  selected: ReadonlySet<K>,
  rangeIds: ReadonlyArray<K>,
  select: boolean
): Set<K> => {
  const next = new Set(selected);
  rangeIds.forEach((id) => (select ? next.add(id) : next.delete(id)));
  return next;
};

/* ---------- Visibilidad de columnas ---------- */

/** Mapa `key → mostrada`. Una clave ausente cuenta como visible. */
export type ColumnVisibility = Record<string, boolean>;

/** Columnas que se muestran: todas salvo las marcadas explícitamente con `false`. */
export const visibleColumnsOf = <C extends { key: string }>(
  columns: ReadonlyArray<C>,
  visibility: Readonly<ColumnVisibility> | undefined
): C[] => columns.filter((c) => visibility?.[c.key] !== false);

/** Invierte la visibilidad de una columna sin mutar (ausente = visible → pasa a oculta). */
export const toggleColumnVisibility = (
  visibility: Readonly<ColumnVisibility> | undefined,
  key: string
): ColumnVisibility => ({ ...visibility, [key]: visibility?.[key] === false });

/* ---------- Redimensionado de columnas ---------- */

/** Ancho mínimo por defecto al redimensionar (px). */
export const DEFAULT_MIN_COLUMN_WIDTH = 60;
/** Paso de las flechas del handle de redimensionado (px). */
export const RESIZE_KEY_STEP = 16;

export type ColumnWidths = Record<string, number>;

/** Acota un ancho al mínimo (redondeado a px enteros). */
export const clampColumnWidth = (width: number, min = DEFAULT_MIN_COLUMN_WIDTH): number =>
  Math.max(min, Math.round(width));

/** Ancho efectivo: el override del usuario gana sobre el `width` declarado. */
export const effectiveColumnWidth = (
  column: { key: string; width?: number },
  widths: Readonly<ColumnWidths> | undefined
): number | undefined => widths?.[column.key] ?? column.width;

/** Mapa de anchos resultante de arrastrar `deltaPx` desde `startWidth`. No muta. */
export const resizeColumn = (
  widths: Readonly<ColumnWidths> | undefined,
  key: string,
  startWidth: number,
  deltaPx: number,
  min = DEFAULT_MIN_COLUMN_WIDTH
): ColumnWidths => ({ ...widths, [key]: clampColumnWidth(startWidth + deltaPx, min) });
