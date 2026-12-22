// El puente entre lo que entrega cada control de `@kapiuara/ui` y `KapiFormValue`, lo que guarda
// el cuestionario. Todo puro: el `.tsx` de cada pregunta sólo conecta.
//
// Regla común: sin contenido, la respuesta es `undefined` (se borra), nunca un objeto vacío.
import { readOwn } from "../own";
import { KAPI_FORM_OTHER_ID } from "../model";
import type {
  KapiFormCell,
  KapiFormMatrixQuestion,
  KapiFormQuestion,
  KapiFormRankingQuestion,
  KapiFormScale,
  KapiFormValue
} from "../model";

/** El id de «Sí» y de «No» en el control de sí o no. */
export type YesNoId = "yes" | "no";

export const textToValue = (text: string): KapiFormValue | undefined => (text === "" ? undefined : { text });

export const numberToValue = (number: number | null): KapiFormValue | undefined =>
  number === null || !Number.isFinite(number) ? undefined : { number };

const pad = (n: number, length = 2): string => String(n).padStart(length, "0");

/** Una fecha del calendario como `AAAA-MM-DD`, por su día local: la hora y la zona no cuentan. */
export const dateToIso = (date: Date): string =>
  `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** `AAAA-MM-DD` como fecha local a medianoche, o `null` si no es una fecha. */
export const isoToDate = (iso: string | undefined): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (match === null) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  // `new Date(2026, 1, 31)` da el 3 de marzo: una fecha que no existe no se acepta.
  if (year < 100) date.setFullYear(year);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
};

export const dateToValue = (date: Date | null): KapiFormValue | undefined =>
  date === null || Number.isNaN(date.getTime()) ? undefined : { date: dateToIso(date) };

export const yesNoToValue = (id: YesNoId): KapiFormValue => ({ yesNo: id === "yes" });

export const valueToYesNo = (value: KapiFormValue | undefined): YesNoId | null =>
  value?.yesNo === undefined ? null : value.yesNo ? "yes" : "no";

/** El id de una opción como lo nombra el control, que llama a «Otro» de otra manera. */
export const toControlChoice = (id: string, controlOther: string): string =>
  id === KAPI_FORM_OTHER_ID ? controlOther : id;

const fromControlChoice = (id: string, controlOther: string): string =>
  id === controlOther ? KAPI_FORM_OTHER_ID : id;

/** La opción elegida de una pregunta de opción única, para el control. */
export const valueToSingleChoice = (value: KapiFormValue | undefined, controlOther: string): string | null =>
  value?.option === undefined ? null : toControlChoice(value.option, controlOther);

/**
 * La respuesta de una opción única. El texto de «Otro» viaja sólo si «Otro» está elegida; mientras
 * no lo esté se conserva aparte, en el control.
 */
export const singleChoiceToValue = (
  id: string | null,
  otherText: string,
  controlOther: string
): KapiFormValue | undefined => {
  if (id === null) return undefined;
  const option = fromControlChoice(id, controlOther);
  return option === KAPI_FORM_OTHER_ID ? { option, other: otherText } : { option };
};

/** Las opciones marcadas de una pregunta de opción múltiple, para el control. */
export const valueToMultipleChoice = (value: KapiFormValue | undefined, controlOther: string): string[] =>
  (value?.options ?? []).map((id) => toControlChoice(id, controlOther));

export const multipleChoiceToValue = (
  ids: readonly string[],
  otherText: string,
  controlOther: string
): KapiFormValue | undefined => {
  if (ids.length === 0) return undefined;
  const options = ids.map((id) => fromControlChoice(id, controlOther));
  return options.includes(KAPI_FORM_OTHER_ID) ? { options, other: otherText } : { options };
};

/** Los valores de una escala, del más bajo al más alto. Un rango roto no da puntos. */
export const scaleValues = (scale: KapiFormScale): number[] => {
  const values: number[] = [];
  if (!Number.isInteger(scale.from) || !Number.isInteger(scale.to)) return values;
  for (let n = scale.from; n <= scale.to && values.length <= 100; n++) values.push(n);
  return values;
};

/** Las columnas de una matriz por id: las opciones, o los valores de la escala como texto. */
export const matrixColumnIds = (question: KapiFormMatrixQuestion): string[] =>
  question.scale !== undefined
    ? scaleValues(question.scale).map(String)
    : (question.options ?? []).map((option) => option.id);

/** La respuesta de una matriz de una opción por fila, como la espera el control: columna por fila. */
export const valueToMatrixSingle = (
  question: KapiFormMatrixQuestion,
  value: KapiFormValue | undefined
): Record<string, string> => {
  const entries: [string, string][] = [];
  for (const row of question.rows ?? []) {
    const cell = readOwn(value?.rows, row.id);
    const column = question.scale !== undefined ? cell?.number : cell?.option;
    if (column !== undefined && column !== null) entries.push([row.id, String(column)]);
  }
  return Object.fromEntries(entries);
};

/** La respuesta de una matriz de varias opciones por fila, como la espera el control. */
export const valueToMatrixMulti = (
  question: KapiFormMatrixQuestion,
  value: KapiFormValue | undefined
): Record<string, string[]> => {
  const entries: [string, string[]][] = [];
  for (const row of question.rows ?? []) {
    const options = readOwn(value?.rows, row.id)?.options;
    if (Array.isArray(options) && options.length > 0) entries.push([row.id, [...options]]);
  }
  return Object.fromEntries(entries);
};

const rowsToValue = (entries: [string, KapiFormCell][]): KapiFormValue | undefined =>
  entries.length === 0 ? undefined : { rows: Object.fromEntries(entries) };

export const matrixSingleToValue = (
  question: KapiFormMatrixQuestion,
  chosen: Partial<Record<string, string>>
): KapiFormValue | undefined => {
  const entries: [string, KapiFormCell][] = [];
  for (const row of question.rows ?? []) {
    const column = readOwn(chosen as Record<string, string>, row.id);
    if (column === undefined) continue;
    entries.push([row.id, question.scale !== undefined ? { number: Number(column) } : { option: column }]);
  }
  return rowsToValue(entries);
};

export const matrixMultiToValue = (
  question: KapiFormMatrixQuestion,
  chosen: Partial<Record<string, readonly string[]>>
): KapiFormValue | undefined => {
  const entries: [string, KapiFormCell][] = [];
  for (const row of question.rows ?? []) {
    const columns = readOwn(chosen as Record<string, readonly string[]>, row.id);
    if (columns !== undefined && columns.length > 0) entries.push([row.id, { options: [...columns] }]);
  }
  return rowsToValue(entries);
};

/** Las filas de una matriz que todavía no tienen respuesta. */
export const unansweredMatrixRows = (
  question: KapiFormMatrixQuestion,
  value: KapiFormValue | undefined
): string[] => {
  const answered = new Set(
    Object.keys(
      question.multiple === true ? valueToMatrixMulti(question, value) : valueToMatrixSingle(question, value)
    )
  );
  return (question.rows ?? []).map((row) => row.id).filter((id) => !answered.has(id));
};

/** Cuántas opciones cuentan en un orden: todas, o las primeras `max`. */
export const rankingSize = (question: KapiFormRankingQuestion): number => {
  const total = (question.options ?? []).length;
  return question.max === undefined ? total : Math.min(Math.max(question.max, 0), total);
};

/**
 * El orden completo que dibuja el control: lo que la persona ya ordenó y, debajo, el resto en el
 * orden de la pregunta. Sin respuesta es `[]`, que para el control es «sin responder».
 */
export const valueToRanking = (optionIds: readonly string[], value: KapiFormValue | undefined): string[] => {
  const order = (value?.order ?? []).filter((id) => optionIds.includes(id));
  return order.length === 0 ? [] : [...order, ...optionIds.filter((id) => !order.includes(id))];
};

/** La respuesta de un orden: sólo los lugares que cuentan. */
export const rankingToValue = (
  question: KapiFormRankingQuestion,
  ids: readonly string[]
): KapiFormValue | undefined => {
  const order = ids.slice(0, rankingSize(question));
  return order.length === 0 ? undefined : { order };
};

/** Los montos de un reparto, sin las opciones vacías. */
export const amountsToValue = (amounts: Partial<Record<string, number>>): KapiFormValue | undefined => {
  const entries = Object.entries(amounts).filter(
    (entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1])
  );
  return entries.length === 0 ? undefined : { amounts: Object.fromEntries(entries) };
};

export const consentToValue = (accepted: boolean): KapiFormValue | undefined =>
  accepted ? { accepted: true } : undefined;

/** Lo que acepta una pregunta de archivo, como el atributo `accept`. */
export const acceptAttribute = (accept: readonly string[] | undefined): string | undefined =>
  accept === undefined || accept.length === 0 ? undefined : accept.join(",");

/**
 * Si el recorrido ofrece «Borrar mi respuesta» en una pregunta opcional de este tipo: los que su
 * propio control no deja volver a «sin responder». Un toque por error en un sí o no, una opción
 * única, una escala, una matriz de una opción por fila o un orden quedaría como respuesta.
 *
 * Los demás se vacían solos: un texto, un número o una fecha se borran, una casilla se desmarca
 * (opción múltiple, matriz de varias por fila, consentimiento), un reparto se deja en blanco y un
 * archivo se quita de la lista.
 */
export const offersClearAnswer = (question: KapiFormQuestion): boolean => {
  switch (question.type) {
    case "yes_no":
    case "single_choice":
    case "scale":
    case "ranking":
      return true;
    case "matrix":
      return question.multiple !== true;
    default:
      return false;
  }
};
