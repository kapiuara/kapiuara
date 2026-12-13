// Lógica pura de KapiTable (sin React): se testea acá, no en el markup.
import type { KapiPopoverSide } from "../overlays/popoverLogic";
import { computeWindow, uniformLayout, type VirtualScroll } from "../../hooks/virtualListLogic";

/** Ancho de la columna de checkboxes (px). Las columnas sticky arrancan después de ésta. */
export const CHECKBOX_COL_WIDTH = 46;
/** Ancho de la columna de selección cuando la cabecera suma el menú de condiciones (`selectionPresets`). */
export const CHECKBOX_PRESETS_COL_WIDTH = 80;
/** Ancho de la columna del expansor de fila (px). Las columnas sticky arrancan después de ésta. */
export const EXPANDER_COL_WIDTH = 44;
/** Ancho asumido para una columna sticky sin `width`. */
export const DEFAULT_STICKY_WIDTH = 170;
/** Filas extra renderizadas arriba/abajo del viewport al virtualizar. */
export const VIRTUAL_BUFFER = 6;

/* ---------- Sticky ---------- */

/** Borde donde se clava una columna fija. */
export type KapiTableStickySide = "left" | "right";
/** Valor de `sticky` de una columna: `true` es la izquierda. */
export type KapiTableSticky = boolean | KapiTableStickySide;

export type StickyColumnInfo = { sticky?: KapiTableSticky | undefined; width?: number | undefined };

/** Lado donde está clavada una columna (`null` si no es fija). `true` cuenta como izquierda. */
export const stickySideOf = (sticky: KapiTableSticky | undefined): KapiTableStickySide | null =>
  sticky === "right" ? "right" : sticky ? "left" : null;

/**
 * ¿La celda tiene un ancho máximo cerrado? Pasa con una columna fija con `width` (su caja queda
 * clavada a ese ancho) o con un ancho redimensionado. Ahí el texto sin cortes (`nowrap`, el default
 * de las celdas) desbordaba y se pintaba encima de la columna de al lado: esas celdas parten líneas.
 */
export const isBoundedColumn = (
  c: { key: string; sticky?: KapiTableSticky | undefined; width?: number | undefined },
  widths: Readonly<Record<string, number | undefined>>
): boolean => widths[c.key] !== undefined || (Boolean(stickySideOf(c.sticky)) && c.width !== undefined);

/**
 * `left` acumulado de cada columna fija a la izquierda (las demás devuelven `undefined`).
 * Arranca en `startOffset` (46 si hay columna de checkboxes, 0 si no).
 */
export const computeStickyOffsets = (
  columns: ReadonlyArray<StickyColumnInfo>,
  startOffset = 0,
  defaultWidth = DEFAULT_STICKY_WIDTH
): Array<number | undefined> => {
  let acc = startOffset;
  return columns.map((c) => {
    if (stickySideOf(c.sticky) !== "left") return undefined;
    const left = acc;
    acc += c.width || defaultWidth;
    return left;
  });
};

/**
 * `right` acumulado de cada columna fija a la derecha, desde el borde hacia adentro (las demás
 * devuelven `undefined`). Arranca en `endOffset`: el ancho de la columna de acciones, que va última.
 */
export const computeStickyRightOffsets = (
  columns: ReadonlyArray<StickyColumnInfo>,
  endOffset = 0,
  defaultWidth = DEFAULT_STICKY_WIDTH
): Array<number | undefined> => {
  const out: Array<number | undefined> = columns.map(() => undefined);
  let acc = endOffset;
  for (let i = columns.length - 1; i >= 0; i--) {
    const c = columns[i]!;
    if (stickySideOf(c.sticky) !== "right") continue;
    out[i] = acc;
    acc += c.width || defaultWidth;
  }
  return out;
};

/**
 * Índice de la última columna fija a la izquierda en orden visible (o -1 si no hay ninguna). Sólo
 * esa columna dibuja la sombra del borde fijo↔scroll: las fijas del medio no, así no se apilan sombras.
 */
export const lastStickyIndex = (columns: ReadonlyArray<{ sticky?: KapiTableSticky | undefined }>): number => {
  let last = -1;
  columns.forEach((c, i) => {
    if (stickySideOf(c.sticky) === "left") last = i;
  });
  return last;
};

/** Índice de la primera columna fija a la derecha (o -1): dibuja la sombra de ese borde. */
export const firstRightStickyIndex = (
  columns: ReadonlyArray<{ sticky?: KapiTableSticky | undefined }>
): number => columns.findIndex((c) => stickySideOf(c.sticky) === "right");

/* ---------- Virtualización ---------- */

export type VisibleRangeInput = {
  total: number;
  rowHeight: number;
  scrollTop: number;
  viewHeight: number;
  buffer?: number | undefined;
};

export type VisibleRange = { start: number; end: number; padTop: number; padBottom: number };

/** Rango de filas a renderizar (altura fija) + el relleno que conserva el alto total. Motor: `virtualListLogic`. */
export const computeVisibleRange = ({
  total,
  rowHeight,
  scrollTop,
  viewHeight,
  buffer = VIRTUAL_BUFFER
}: VisibleRangeInput): VisibleRange => {
  if (total <= 0 || rowHeight <= 0) return { start: 0, end: Math.max(0, total), padTop: 0, padBottom: 0 };
  return computeWindow(uniformLayout(total, rowHeight), { scrollTop, viewHeight, overscan: buffer });
};

/** Lo que la tabla virtual guarda del scroll: posición y alto visible. */
export type ScrollWindow = VirtualScroll;

/**
 * Próximo estado de scroll de la tabla virtual: devuelve `prev` (misma referencia) mientras el rango
 * de filas no cambie, así el `setState` funcional se saltea y el scroll dentro de una fila no
 * re-renderiza. Sólo cuando entra o sale una fila devuelve `next`.
 */
export const nextScrollWindow = (
  prev: ScrollWindow,
  next: ScrollWindow,
  { total, rowHeight, buffer }: { total: number; rowHeight: number; buffer?: number | undefined }
): ScrollWindow => {
  const a = computeVisibleRange({ total, rowHeight, buffer, ...prev });
  const b = computeVisibleRange({ total, rowHeight, buffer, ...next });
  return a.start === b.start && a.end === b.end ? prev : next;
};

/* ---------- Paginación ---------- */

export type KapiPaginationInput = { page: number; pageSize: number; total: number };
export type KapiPaginationInfo = {
  totalPages: number;
  from: number;
  to: number;
  canPrev: boolean;
  canNext: boolean;
  page: number;
};

/** Datos del footer de paginación (páginas desde 1). La página se acota al rango válido. */
export const computePagination = ({ page, pageSize, total }: KapiPaginationInput): KapiPaginationInfo => {
  const size = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / size));
  const clamped = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (clamped - 1) * size + 1;
  const to = Math.min(total, clamped * size);
  return { totalPages, from, to, canPrev: clamped > 1, canNext: clamped < totalPages, page: clamped };
};

/* ---------- Sorting ---------- */

export type KapiTableSortDirection = "asc" | "desc";
export type KapiTableSortState = { key: string; direction: KapiTableSortDirection };
export type KapiTableSortValue = string | number | boolean | Date | null | undefined;

const isNullish = (v: KapiTableSortValue): v is null | undefined =>
  v === null ||
  v === undefined ||
  (typeof v === "number" && Number.isNaN(v)) ||
  (v instanceof Date && Number.isNaN(v.getTime()));

const toComparable = (v: Exclude<KapiTableSortValue, null | undefined>): number | string => {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "boolean") return v ? 1 : 0;
  return v;
};

/**
 * Comparador ascendente. Números y fechas numéricamente; textos con orden natural
 * ("a2" < "a10") sin distinguir mayúsculas/acentos; tipos mezclados como texto.
 * Los vacíos (null/undefined/NaN) van al final; con `direction: "desc"` se invierte el
 * orden de los valores pero los vacíos siguen al final. `locale` (BCP 47) define el orden de los
 * textos; sin valor, el del runtime.
 */
/** `locale` usable por `localeCompare`; uno mal formado (ej. `en_US`) cae al del runtime en vez de lanzar. */
const safeLocaleCache = new Map<string, string | undefined>();
export const safeLocale = (locale?: string): string | undefined => {
  if (!locale) return undefined;
  // Se llama por comparación dentro del sort: se cachea para no canonicalizar n·log n veces.
  if (safeLocaleCache.has(locale)) return safeLocaleCache.get(locale);
  let resolved: string | undefined;
  try {
    resolved = Intl.getCanonicalLocales(locale)[0];
  } catch {
    resolved = undefined;
  }
  safeLocaleCache.set(locale, resolved);
  return resolved;
};

/*
 * Un `Intl.Collator` por locale: `a.localeCompare(b, locale, options)` arma uno nuevo en cada
 * comparación, y ordenar 5000 filas son ~60.000 comparaciones. Mismo resultado (ECMA-402 define
 * `localeCompare` con opciones como `new Intl.Collator(locale, options).compare`).
 */
const collators = new Map<string, Intl.Collator>();
const collatorFor = (locale: string | undefined): Intl.Collator => {
  const key = locale ?? "";
  let collator = collators.get(key);
  if (!collator) {
    collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    collators.set(key, collator);
  }
  return collator;
};

export const compareSortValues = (
  a: KapiTableSortValue,
  b: KapiTableSortValue,
  direction: KapiTableSortDirection = "asc",
  locale?: string
): number => {
  const an = isNullish(a);
  const bn = isNullish(b);
  if (an || bn) return an && bn ? 0 : an ? 1 : -1;
  const x = toComparable(a as Exclude<KapiTableSortValue, null | undefined>);
  const y = toComparable(b as Exclude<KapiTableSortValue, null | undefined>);
  let r: number;
  if (typeof x === "number" && typeof y === "number") r = x - y;
  else r = collatorFor(safeLocale(locale)).compare(String(x), String(y));
  return direction === "desc" ? -r : r;
};

/** Ordena sin mutar y de forma estable (empates conservan el orden original). */
export const sortRows = <R>(
  rows: ReadonlyArray<R>,
  getValue: (row: R) => KapiTableSortValue,
  direction: KapiTableSortDirection,
  locale?: string
): R[] => {
  const loc = safeLocale(locale);
  return rows
    .map((row, index) => ({ row, index, value: getValue(row) }))
    .sort((p, q) => compareSortValues(p.value, q.value, direction, loc) || p.index - q.index)
    .map((p) => p.row);
};

/** Lo que `sortRowsByColumn` necesita de una columna (subconjunto de `KapiTableColumn`). */
export type KapiTableSortColumn<R> = {
  key: string;
  sortable?: boolean | undefined;
  sortValue?: ((row: R) => KapiTableSortValue) | undefined;
};

/**
 * Ordena las filas como lo hace la tabla: por `sortValue` de la columna activa o, sin él, por el valor
 * de la celda (`row[key]`). Sin orden, o si la columna no existe o no es `sortable`, devuelve las mismas
 * filas (misma referencia). Para paginar del lado del cliente con `manualSort`:
 * `paginateRows(sortRowsByColumn(rows, columns, sort), page, pageSize)`.
 */
/** Valor crudo de una celda (`row[key]`). Una sola fuente para el orden, el CSV y el render de KapiTable. */
export const readCell = (row: unknown, key: string): unknown => (row as Record<string, unknown>)[key];

export const sortRowsByColumn = <R>(
  rows: ReadonlyArray<R>,
  columns: ReadonlyArray<KapiTableSortColumn<R>>,
  sort: KapiTableSortState | null | undefined,
  locale?: string
): ReadonlyArray<R> => {
  if (!sort) return rows;
  const col = columns.find((c) => c.key === sort.key);
  if (!col || !col.sortable) return rows;
  const getValue = (r: R): KapiTableSortValue =>
    col.sortValue ? col.sortValue(r) : (readCell(r, col.key) as KapiTableSortValue);
  return sortRows(rows, getValue, sort.direction, locale);
};

/** Filas de una página (desde 1). Acota la página y el tamaño igual que `computePagination`. */
export const paginateRows = <R>(rows: ReadonlyArray<R>, page: number, pageSize: number): R[] => {
  const { from, to } = computePagination({ page, pageSize, total: rows.length });
  return from === 0 ? [] : rows.slice(from - 1, to);
};

/** Ciclo del click en un header: sin orden → asc → desc → sin orden. Otra columna arranca en asc. */
/**
 * Orden elegido en el «Ordenar por» del modo tarjeta: `""` lo quita, una columna nueva empieza
 * ascendente y la misma conserva su dirección (la cambia el botón de al lado, `flipSortDirection`).
 */
export const sortFromSelect = (
  current: KapiTableSortState | null | undefined,
  key: string
): KapiTableSortState | null => {
  if (key === "") return null;
  return current?.key === key ? current : { key, direction: "asc" };
};

/** Invierte la dirección del orden actual; sin orden no hay nada que invertir. */
export const flipSortDirection = (
  current: KapiTableSortState | null | undefined
): KapiTableSortState | null =>
  current ? { key: current.key, direction: current.direction === "asc" ? "desc" : "asc" } : null;

export const nextSortState = (
  current: KapiTableSortState | null | undefined,
  key: string
): KapiTableSortState | null => {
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

// El tramo (Shift + click) vive en `hooks/rangeSelectLogic`, compartido con otras listas tildables.
export { applyRangeSelection, rangeBetween } from "../../hooks/rangeSelectLogic";

/**
 * Selection after picking a condition: inside `rowIds` (what the table knows) the selection becomes
 * exactly `nextIds`; ids of `selected` outside `rowIds` are kept. Does not mutate.
 */
export const selectOnlyWithin = <K>(
  selected: ReadonlySet<K>,
  rowIds: ReadonlyArray<K>,
  nextIds: ReadonlyArray<K>
): Set<K> => {
  const known = new Set(rowIds);
  const next = new Set<K>();
  selected.forEach((id) => {
    if (!known.has(id)) next.add(id);
  });
  nextIds.forEach((id) => next.add(id));
  return next;
};

/* ---------- Visibilidad de columnas ---------- */

/** Mapa `key → mostrada`. Una clave ausente cuenta como visible. */
export type KapiTableColumnVisibility = Record<string, boolean>;

/** Columnas que se muestran: todas salvo las marcadas explícitamente con `false`. */
export const visibleColumnsOf = <C extends { key: string }>(
  columns: ReadonlyArray<C>,
  visibility: Readonly<KapiTableColumnVisibility> | undefined
): C[] => columns.filter((c) => visibility?.[c.key] !== false);

/** Invierte la visibilidad de una columna sin mutar (ausente = visible → pasa a oculta). */
export const toggleColumnVisibility = (
  visibility: Readonly<KapiTableColumnVisibility> | undefined,
  key: string
): KapiTableColumnVisibility => ({ ...visibility, [key]: visibility?.[key] === false });

/* ---------- Columnas fijadas ---------- */

/** Claves de las columnas fijadas en cada borde (el orden no importa: manda el de `columns`). */
export type KapiTableColumnPinning = { left: string[]; right: string[] };
/**
 * Lo que aceptan `pinnedColumns` / `defaultPinnedColumns` y la lógica de fijado: lo mismo, de sólo
 * lectura (un `as const` sirve). Interno: las props lo escriben en línea. `onPinnedColumnsChange`
 * sigue entregando un `KapiTableColumnPinning` mutable.
 */
export type TableColumnPinningInput = { readonly left: readonly string[]; readonly right: readonly string[] };

/** Fijadas iniciales: las columnas marcadas `sticky`, por lado. */
export const stickyKeysOf = (
  columns: ReadonlyArray<{ key: string; sticky?: KapiTableSticky | undefined }>
): KapiTableColumnPinning => ({
  left: columns.filter((c) => stickySideOf(c.sticky) === "left").map((c) => c.key),
  right: columns.filter((c) => stickySideOf(c.sticky) === "right").map((c) => c.key)
});

/**
 * Columnas en orden de dibujo con el fijado aplicado: las fijadas a la izquierda (`sticky: true`), las
 * libres (sin `sticky`) y las fijadas a la derecha (`sticky: "right"`), cada grupo en el orden de
 * `columns`. Así cada grupo queda contiguo a su borde, que es lo único que `position: sticky` puede
 * clavar. Una clave en los dos lados queda a la izquierda. Una columna cuyo lado no cambia se devuelve igual.
 */
export const pinColumns = <C extends { key: string; sticky?: KapiTableSticky | undefined }>(
  columns: ReadonlyArray<C>,
  pinned: TableColumnPinningInput
): C[] => {
  const left = new Set(pinned.left);
  const right = new Set(pinned.right);
  const groups: Record<"left" | "free" | "right", C[]> = { left: [], free: [], right: [] };
  for (const c of columns) {
    const side: KapiTableStickySide | null = left.has(c.key) ? "left" : right.has(c.key) ? "right" : null;
    const next =
      side === stickySideOf(c.sticky)
        ? c
        : { ...c, sticky: side === "right" ? ("right" as const) : side === "left" };
    groups[side ?? "free"].push(next);
  }
  return [...groups.left, ...groups.free, ...groups.right];
};

/** Fija una columna en un lado (la saca del otro si estaba) o la suelta con `null`. No muta. */
export const setColumnPin = (
  pinned: TableColumnPinningInput,
  key: string,
  side: KapiTableStickySide | null
): KapiTableColumnPinning => {
  const left = pinned.left.filter((k) => k !== key);
  const right = pinned.right.filter((k) => k !== key);
  if (side === "left") left.push(key);
  if (side === "right") right.push(key);
  return { left, right };
};

/**
 * Deja fijadas en `side` exactamente las columnas `keys` (lo que devuelve la lista tildable de ese
 * lado): las que siguen conservan su orden, las nuevas van al final y salen del otro lado.
 */
export const setSidePins = (
  pinned: TableColumnPinningInput,
  side: KapiTableStickySide,
  keys: readonly string[]
): KapiTableColumnPinning => {
  const other: KapiTableStickySide = side === "left" ? "right" : "left";
  const wanted = new Set(keys);
  const kept = pinned[side].filter((k) => wanted.has(k));
  const added = keys.filter((k) => !pinned[side].includes(k));
  const next = [...kept, ...added];
  const rest = pinned[other].filter((k) => !wanted.has(k));
  return side === "left" ? { left: next, right: rest } : { left: rest, right: next };
};

/** Margen (px) que el panel "Columnas" deja al borde de la ventana al recortar su alto. */
const COLUMNS_PANEL_MARGIN = 16;

/**
 * Opciones del motor para el panel "Columnas": abajo del botón, alineado a su fin; arriba si abajo no
 * entra y arriba hay más lugar. Sólo decide el lado (el CSS lo posiciona con `kapi-dropdown__menu--up`).
 */
export const COLUMNS_PANEL_PLACEMENT = {
  side: "bottom",
  align: "end",
  offset: 6,
  flip: "auto",
  shift: false
} as const;

/**
 * Alto que el motor usa para decidir el lado del panel "Columnas" (no se mide: el alto real ya sale
 * recortado). 370 + `offset` = 376 = los 360px cómodos más el margen de 16 al borde.
 */
export const COLUMNS_PANEL_ESTIMATE = { width: 240, height: 370 } as const;

/** Bordes `position: fixed` del panel "Columnas"; `"auto"` en los que no lo atan. */
export type ColumnsPanelPosition = {
  top: number | "auto";
  bottom: number | "auto";
  left: number | "auto";
  right: number | "auto";
};

/**
 * Dónde va el panel "Columnas", portaleado a la raíz con `position: fixed`, una vez que el motor
 * (`usePlacement`) eligió el lado. Se ata al borde del botón y no a un tamaño estimado: abierto hacia
 * arriba termina justo sobre el botón aunque mida menos que el estimado, y alineado al borde final
 * aunque sea más ancho. El hueco con el botón lo pone el margen de `kapi-dropdown__menu--up/--down`.
 * `viewport` es la caja de `position: fixed` (sin barras de scroll: `clientWidth`/`clientHeight`).
 */
export const columnsPanelPosition = (
  side: KapiPopoverSide,
  button: { top: number; bottom: number; left: number; right: number },
  viewport: { width: number; height: number },
  rtl: boolean
): ColumnsPanelPosition => ({
  top: side === "top" ? "auto" : button.bottom,
  bottom: side === "top" ? viewport.height - button.top : "auto",
  left: rtl ? button.left : "auto",
  right: rtl ? "auto" : viewport.width - button.right
});

/** Alto máximo del panel "Columnas" en el lado elegido: el lugar hasta el borde, entre 220 y 560px. */
export const columnsPanelMaxHeight = (
  side: KapiPopoverSide,
  button: { top: number; bottom: number },
  viewportHeight: number,
  margin = COLUMNS_PANEL_MARGIN
): number => {
  const room = side === "top" ? button.top - margin : viewportHeight - button.bottom - margin;
  return Math.max(220, Math.min(room, 560));
};

/* ---------- Menú del encabezado ---------- */

/** Acción del menú de click derecho de un encabezado (`headerMenu`). */
export type KapiTableHeaderAction =
  "sort-asc" | "sort-desc" | "sort-clear" | "pin-left" | "pin-right" | "unpin" | "hide";

/**
 * Acciones que ofrece el encabezado de una columna, agrupadas (ordenar · fijar · ocultar) y sin
 * grupos vacíos. "Quitar orden" solo aparece si la tabla ordena por esa columna; "Ocultar" nunca
 * deja la tabla sin columnas.
 */
export const headerMenuActions = (
  column: { key: string; sortable?: boolean | undefined; hideable?: boolean | undefined },
  ctx: {
    sort: KapiTableSortState | null | undefined;
    pinned: TableColumnPinningInput;
    canPin: boolean;
    canHide: boolean;
    visibleCount: number;
  }
): KapiTableHeaderAction[][] => {
  const groups: KapiTableHeaderAction[][] = [];
  if (column.sortable) {
    const sort: KapiTableHeaderAction[] = ["sort-asc", "sort-desc"];
    if (ctx.sort?.key === column.key) sort.push("sort-clear");
    groups.push(sort);
  }
  if (ctx.canPin) {
    // Se ofrecen los lados donde NO está: desde una fijada, un clic la pasa al otro borde.
    const side = ctx.pinned.left.includes(column.key)
      ? "left"
      : ctx.pinned.right.includes(column.key)
        ? "right"
        : null;
    const pin: KapiTableHeaderAction[] = [];
    if (side !== "left") pin.push("pin-left");
    if (side !== "right") pin.push("pin-right");
    if (side) pin.push("unpin");
    groups.push(pin);
  }
  if (ctx.canHide && column.hideable !== false && ctx.visibleCount > 1) groups.push(["hide"]);
  return groups;
};

/* ---------- Borde con scroll ---------- */

/**
 * Clases del contenedor con scroll:
 * - `is-corta-derecha` difumina el borde derecho cuando queda contenido a la derecha y no hay nada
 *   clavado en ese borde (columna de acciones o fijas a la derecha): la máscara fundiría lo que no se mueve.
 * - `is-shaded-start` / `is-shaded-end` prenden las sombras de las fijas de cada borde, solo cuando
 *   hay contenido escondido debajo de ellas.
 */
export const tableWrapClass = ({
  cortaDerecha,
  cortaIzquierda,
  rightEdge
}: {
  cortaDerecha: boolean;
  cortaIzquierda: boolean;
  rightEdge: boolean;
}) =>
  `kapi-tablewrap${cortaDerecha && !rightEdge ? " is-corta-derecha" : ""}${cortaIzquierda ? " is-shaded-start" : ""}${cortaDerecha ? " is-shaded-end" : ""}`;

/* ---------- Redimensionado de columnas ---------- */

/** Ancho mínimo por defecto al redimensionar (px). */
export const DEFAULT_MIN_COLUMN_WIDTH = 60;
/** Paso de las flechas del handle de redimensionado (px). */
export const RESIZE_KEY_STEP = 16;

export type KapiTableColumnWidths = Record<string, number>;

/** Acota un ancho al mínimo (redondeado a px enteros). */
export const clampColumnWidth = (width: number, min = DEFAULT_MIN_COLUMN_WIDTH): number =>
  Math.max(min, Math.round(width));

/** Ancho efectivo: el override del usuario gana sobre el `width` declarado. */
export const effectiveColumnWidth = (
  column: { key: string; width?: number | undefined },
  widths: Readonly<KapiTableColumnWidths> | undefined
): number | undefined => widths?.[column.key] ?? column.width;

/** Mapa de anchos resultante de arrastrar `deltaPx` desde `startWidth`. No muta. */
export const resizeColumn = (
  widths: Readonly<KapiTableColumnWidths> | undefined,
  key: string,
  startWidth: number,
  deltaPx: number,
  min = DEFAULT_MIN_COLUMN_WIDTH
): KapiTableColumnWidths => ({ ...widths, [key]: clampColumnWidth(startWidth + deltaPx, min) });

/* ---------- Filtro de la tabla ---------- */

/** Texto comparable: minúsculas, sin acentos (á → a, ñ → n) y sin espacios en los bordes. */
export const normalizeFilterText = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Términos del filtro (separados por espacios), normalizados. Texto vacío → `[]`. */
export const filterTerms = (query: string): string[] =>
  normalizeFilterText(query).split(/\s+/).filter(Boolean);

const filterCellText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  return normalizeFilterText(String(value));
};

/**
 * La fila coincide si CADA término aparece dentro del valor de ALGUNA columna (Y entre términos,
 * O entre columnas). Sin términos, todo coincide. Los vacíos no coinciden con nada.
 */
export const rowMatchesFilter = (values: ReadonlyArray<unknown>, terms: ReadonlyArray<string>): boolean => {
  if (terms.length === 0) return true;
  const texts = values.map(filterCellText);
  return terms.every((t) => texts.some((v) => v.includes(t)));
};

/** Filtra sin mutar y conservando el orden. Sin texto devuelve `rows` (misma referencia). */
export const filterRows = <R>(
  rows: ReadonlyArray<R>,
  getValues: (row: R) => ReadonlyArray<unknown>,
  query: string
): ReadonlyArray<R> => {
  const terms = filterTerms(query);
  if (terms.length === 0) return rows;
  return rows.filter((r) => rowMatchesFilter(getValues(r), terms));
};

/** Filtro de la tabla: texto y columna donde buscar (`null` = todas). */
export type KapiTableFilterState = { text: string; column: string | null };

/** Hay filtro si el texto tiene al menos un término. */
export const isFilterActive = (filter: KapiTableFilterState): boolean => filterTerms(filter.text).length > 0;

/**
 * Columnas donde busca el filtro: la elegida si existe y es filtrable; si no (o con `null`), todas
 * las que no se excluyen con `filterable: false`.
 */
export const filterSearchColumns = <C extends { key: string; filterable?: boolean | undefined }>(
  columns: ReadonlyArray<C>,
  column: string | null
): C[] => {
  const searchable = columns.filter((c) => c.filterable !== false);
  const chosen = column === null ? undefined : searchable.find((c) => c.key === column);
  return chosen ? [chosen] : searchable;
};

/* ---------- Exportar CSV ---------- */

/** Texto que parece un número (con signo opcional): no es una fórmula. */
const NUMERIC_TEXT = /^[+-]?\d+([.,]\d+)?$/;
/** Inicios que una planilla interpreta como fórmula (inyección CSV). */
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Una celda CSV (RFC 4180): vacíos → "", fechas en ISO; cita si tiene comillas, el separador o
 * saltos de línea. Los textos que empiezan como fórmula (= + - @ tab) llevan un apóstrofo delante.
 */
export const csvCell = (value: unknown, separator = ","): string => {
  if (value === null || value === undefined) return "";
  let text: string;
  if (value instanceof Date) text = Number.isNaN(value.getTime()) ? "" : value.toISOString();
  else text = String(value);
  if (typeof value === "string" && FORMULA_START.test(text) && !NUMERIC_TEXT.test(text)) text = `'${text}`;
  return text.includes('"') || text.includes(separator) || /[\r\n]/.test(text)
    ? `"${text.replace(/"/g, '""')}"`
    : text;
};

/** CSV completo: header + filas, líneas separadas por CRLF. */
export const buildCsv = (
  header: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
  separator = ","
): string =>
  [header, ...rows].map((line) => line.map((v) => csvCell(v, separator)).join(separator)).join("\r\n");

/**
 * El nombre en texto de una columna: su `label` si es texto o número, si no su `textLabel`.
 * `undefined` si no tiene ninguno.
 */
export const columnText = (column: { label: unknown; textLabel?: string | undefined }): string | undefined =>
  typeof column.label === "string" || typeof column.label === "number"
    ? String(column.label)
    : column.textLabel;

/** Título de la columna en el CSV: su nombre en texto (`columnText`), si no la key. */
export const csvHeaderOf = (column: {
  key: string;
  label: unknown;
  textLabel?: string | undefined;
}): string => columnText(column) ?? column.key;

/** Nombre del archivo: default "tabla.csv"; agrega ".csv" si falta. */
export const csvFileName = (name: string | undefined): string => {
  const base = name?.trim() || "tabla";
  return /\.csv$/i.test(base) ? base : `${base}.csv`;
};

/** Opciones del selector de columna del filtro: las columnas filtrables con su título. */
export const filterColumnOptions = (
  columns: ReadonlyArray<{ key: string; label: unknown; filterable?: boolean | undefined }>
): Array<{ value: string; label: string }> =>
  filterSearchColumns(columns, null).map((c) => ({ value: c.key, label: csvHeaderOf(c) }));

/**
 * Nombre accesible del checkbox de una fila: `"{selectRowNamed} {etiqueta}"` con la etiqueta de
 * `rowLabel` o, por defecto, el valor primitivo (texto/número no vacío) de la primera columna visible;
 * si no hay, `"{selectRow} {posición}"` (posición desde 1). Pura.
 */
export const rowSelectLabel = <T>(
  row: T,
  columns: ReadonlyArray<{ key: string }>,
  position: number,
  texts: { selectRow: string; selectRowNamed: string },
  rowLabel?: (row: T) => string
): string => {
  let label: string | undefined;
  if (rowLabel) label = rowLabel(row);
  else {
    const first = columns[0];
    const value = first ? (row as Record<string, unknown>)[first.key] : undefined;
    if (typeof value === "string" || typeof value === "number") label = String(value);
  }
  return label?.trim() ? `${texts.selectRowNamed} ${label.trim()}` : `${texts.selectRow} ${position}`;
};
