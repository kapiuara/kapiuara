/** Lógica pura de KapiRepeater: filas (agregar, quitar, actualizar con `min`/`max`), foco e ids. */

/** Columna del encabezado: su rótulo también nombra los campos de esa columna. */
export type KapiRepeaterColumn<Id extends string = string> = {
  /** Identificador de la columna: lo usan `KapiRepeaterCell` y `KapiRepeaterTotal`. */
  id: Id;
  /** Rótulo visible en el encabezado (y de cada campo cuando la fila se apila). */
  label: string;
  /** Ancho de la columna: un número son px, un string pasa tal cual (`"2fr"`). Sin él reparte el resto. */
  width?: number | string | undefined;
};

/** Si se puede agregar una fila más (`max` sin definir = sin tope). */
export const canAddRow = (count: number, max: number | undefined): boolean =>
  max === undefined || count < max;

/** Si se puede quitar una fila (`min` sin definir = hasta cero). */
export const canRemoveRow = (count: number, min: number | undefined): boolean => count > (min ?? 0);

/** Agrega `row` al final. En el tope devuelve la misma lista. */
export const addRow = <Row>(rows: readonly Row[], row: Row, max: number | undefined): readonly Row[] =>
  canAddRow(rows.length, max) ? [...rows, row] : rows;

/** Quita la fila `index`. En el mínimo, o con un índice que no existe, devuelve la misma lista. */
export const removeRow = <Row>(
  rows: readonly Row[],
  index: number,
  min: number | undefined
): readonly Row[] => {
  if (index < 0 || index >= rows.length || !canRemoveRow(rows.length, min)) return rows;
  return rows.filter((_, i) => i !== index);
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Actualiza la fila `index`: sobre una fila objeto el cambio se mezcla (un parche), y cualquier otra
 * fila (un string, un arreglo) se reemplaza. Con un índice que no existe devuelve la misma lista.
 */
export const updateRow = <Row>(
  rows: readonly Row[],
  index: number,
  change: Partial<Row> | Row
): readonly Row[] => {
  if (index < 0 || index >= rows.length) return rows;
  return rows.map((row, i) => {
    if (i !== index) return row;
    return isPlainObject(row) && isPlainObject(change) ? ({ ...row, ...change } as Row) : (change as Row);
  });
};

/** A dónde va el foco después de quitar una fila. */
export type KapiRepeaterFocusTarget = { kind: "row"; index: number } | { kind: "add" };

/**
 * Foco tras quitar la fila `removed`, con `remaining` filas después de quitarla: la fila que ocupa su
 * lugar (la siguiente), si era la última la anterior, y sin filas el botón de agregar.
 */
export const focusAfterRemove = (removed: number, remaining: number): KapiRepeaterFocusTarget =>
  remaining <= 0 ? { kind: "add" } : { kind: "row", index: Math.min(removed, remaining - 1) };

/**
 * Ids de fila para `count` filas: conserva los que hay, crea los que faltan al final y descarta los
 * que sobran del final. Sin cambios devuelve la misma lista.
 */
export const reconcileRowIds = (
  ids: readonly string[],
  count: number,
  next: () => string
): readonly string[] => {
  if (ids.length === count) return ids;
  if (ids.length > count) return ids.slice(0, count);
  const out = [...ids];
  while (out.length < count) out.push(next());
  return out;
};

/** `grid-template-columns` de los campos de una fila (sin la columna del botón de quitar). */
export const repeaterTemplate = (columns: readonly KapiRepeaterColumn[]): string =>
  columns
    .map(({ width }) =>
      width === undefined
        ? "minmax(0, 1fr)"
        : typeof width === "number"
          ? `${width}px`
          : /fr$/.test(width.trim())
            ? `minmax(0, ${width.trim()})`
            : width
    )
    .join(" ");

/** Línea de grilla (desde 1) de la columna `id`, o `null` si no está declarada. */
export const repeaterColumnIndex = (
  columns: readonly KapiRepeaterColumn[] | undefined,
  id: string
): number | null => {
  const index = columns?.findIndex((column) => column.id === id) ?? -1;
  return index < 0 ? null : index + 1;
};
