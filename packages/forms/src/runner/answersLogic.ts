// Leer y escribir una respuesta dentro de `KapiFormAnswers` sin modificar lo que llega: el
// recorrido es controlado, así que cada cambio entrega un objeto nuevo.
import { readOwn } from "../own";
import type { KapiFormAnswers, KapiFormRepeatedAnswers, KapiFormValue } from "../model";

/** Dónde vive una respuesta: la sección, el elemento si la sección se repite, y la pregunta. */
export type FormAnswerPlace = {
  sectionId: string;
  elementId: string | null;
  questionId: string;
};

type Answers = Record<string, KapiFormValue>;

/** Las respuestas vacías con las que arranca un cuestionario. */
export const EMPTY_FORM_ANSWERS: KapiFormAnswers = { answers: {} };

/** Una copia con la clave puesta, o sin ella si el valor es `undefined`. La clave queda como propia aunque se llame `__proto__`. */
const withKey = <T>(
  record: Record<string, T> | undefined,
  key: string,
  value: T | undefined
): Record<string, T> => {
  const entries = Object.entries(record ?? {}).filter(([name]) => name !== key);
  if (value !== undefined) entries.push([key, value]);
  return Object.fromEntries(entries);
};

/** La respuesta a una pregunta, o `undefined` si no hay. */
export const readFormAnswer = (
  answers: KapiFormAnswers,
  place: FormAnswerPlace
): KapiFormValue | undefined => {
  if (place.elementId === null) return readOwn(answers.answers, place.questionId);
  const element = readOwn(readOwn(answers.repeated, place.sectionId), place.elementId);
  return readOwn(element?.answers, place.questionId);
};

const writeElement = (
  answers: KapiFormAnswers,
  sectionId: string,
  elementId: string,
  element: KapiFormRepeatedAnswers
): KapiFormAnswers => ({
  ...answers,
  repeated: withKey(
    answers.repeated,
    sectionId,
    withKey(readOwn(answers.repeated, sectionId), elementId, element)
  )
});

/** Las respuestas con una cambiada. Con `undefined` la respuesta se borra. */
export const writeFormAnswer = (
  answers: KapiFormAnswers,
  place: FormAnswerPlace,
  value: KapiFormValue | undefined
): KapiFormAnswers => {
  if (place.elementId === null) {
    return { ...answers, answers: withKey<KapiFormValue>(answers.answers, place.questionId, value) };
  }
  const element = readOwn(readOwn(answers.repeated, place.sectionId), place.elementId);
  const next: Answers = withKey<KapiFormValue>(element?.answers, place.questionId, value);
  return writeElement(answers, place.sectionId, place.elementId, { ...element, answers: next });
};

/** Si la persona salteó un elemento de una sección repetida. */
export const isNotApplicable = (answers: KapiFormAnswers, sectionId: string, elementId: string): boolean =>
  readOwn(readOwn(answers.repeated, sectionId), elementId)?.notApplicable === true;

/**
 * Las respuestas con un elemento salteado o vuelto a responder. Lo ya respondido se conserva: si la
 * persona se arrepiente, lo encuentra como lo dejó (el evaluador lo descarta mientras esté salteado).
 */
export const writeNotApplicable = (
  answers: KapiFormAnswers,
  sectionId: string,
  elementId: string,
  notApplicable: boolean
): KapiFormAnswers => {
  const element = readOwn(readOwn(answers.repeated, sectionId), elementId);
  const { notApplicable: _dropped, ...rest } = element ?? {};
  return writeElement(answers, sectionId, elementId, notApplicable ? { ...rest, notApplicable: true } : rest);
};

/** Si hay algo respondido, en cualquier parte. */
export const hasFormAnswers = (answers: KapiFormAnswers): boolean =>
  Object.keys(answers.answers ?? {}).length > 0 ||
  Object.values(answers.repeated ?? {}).some((elements) =>
    Object.values(elements ?? {}).some(
      (element) => element?.notApplicable === true || Object.keys(element?.answers ?? {}).length > 0
    )
  );
