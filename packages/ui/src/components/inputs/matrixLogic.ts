/*
 * Pure logic of `KapiMatrix`. The value is a record by row id: a row missing from the record is
 * unanswered. In multiple mode a row never stays with an empty list (its key is dropped instead),
 * so «unanswered» has one shape for whoever reads the value.
 */

/** Lo que la lógica necesita de una fila. */
export type MatrixRowLike<RowId extends string = string> = {
  readonly id: RowId;
  readonly disabled?: boolean | undefined;
};

/** Valor de elección única: el id de la columna elegida por fila respondida. */
export type MatrixSingleValue<RowId extends string = string, ColId extends string = string> = Partial<
  Record<RowId, ColId>
>;

/** Valor de elección múltiple: los ids de las columnas elegidas por fila respondida, en el orden elegido. */
export type MatrixMultiValue<RowId extends string = string, ColId extends string = string> = Partial<
  Record<RowId, readonly ColId[]>
>;

/** Cualquiera de las dos formas, para los helpers que sólo leen. */
export type MatrixAnyValue<RowId extends string = string, ColId extends string = string> = Partial<
  Record<RowId, ColId | readonly ColId[]>
>;

/** Las respuestas de una fila como lista, en cualquiera de los dos modos: `[]` si está sin responder. */
export const matrixRowAnswers = <RowId extends string, ColId extends string>(
  value: MatrixAnyValue<RowId, ColId>,
  rowId: NoInfer<RowId>
): readonly ColId[] => {
  const answer: ColId | readonly ColId[] | undefined = value[rowId];
  if (answer === undefined) return [];
  return typeof answer === "string" ? [answer] : answer;
};

/** Elección única: fija la respuesta de una fila. Devuelve el mismo registro si ya era esa. */
export const chooseMatrixAnswer = <RowId extends string, ColId extends string>(
  value: MatrixSingleValue<RowId, ColId>,
  rowId: NoInfer<RowId>,
  columnId: NoInfer<ColId>
): MatrixSingleValue<RowId, ColId> =>
  value[rowId] === columnId ? value : ({ ...value, [rowId]: columnId } as MatrixSingleValue<RowId, ColId>);

/**
 * Elección múltiple: suma la columna a la fila, o la quita si ya estaba elegida. Las nuevas van al
 * final (el orden en que se eligieron). Al quitar la última respuesta, la fila sale del registro.
 */
export const toggleMatrixAnswer = <RowId extends string, ColId extends string>(
  value: MatrixMultiValue<RowId, ColId>,
  rowId: NoInfer<RowId>,
  columnId: NoInfer<ColId>
): Partial<Record<RowId, ColId[]>> => {
  const next: Partial<Record<string, ColId[]>> = {};
  for (const [key, list] of Object.entries<readonly ColId[] | undefined>(value)) {
    if (list !== undefined && key !== rowId) next[key] = [...list];
  }
  const current: readonly ColId[] = value[rowId] ?? [];
  const row = current.includes(columnId) ? current.filter((id) => id !== columnId) : [...current, columnId];
  if (row.length > 0) next[rowId] = row;
  return next as Partial<Record<RowId, ColId[]>>;
};

/**
 * Los ids de las filas sin responder, en el orden de las filas: las que faltan en el valor o tienen
 * la lista vacía. Las filas deshabilitadas no cuentan, porque nadie puede responderlas. Es lo que
 * una matriz obligatoria le pasa a `invalidRows`.
 */
export const unansweredRows = <RowId extends string>(
  rows: readonly MatrixRowLike<RowId>[],
  value: MatrixAnyValue<NoInfer<RowId>>
): RowId[] =>
  rows
    .filter((row) => row.disabled !== true && matrixRowAnswers(value, row.id).length === 0)
    .map((row) => row.id);

/** Nombre con el que una fila viaja en un formulario nativo: `<name>[<rowId>]`. */
export const matrixFieldName = (name: string, rowId: string): string => `${name}[${rowId}]`;
