// Las operaciones sobre las opciones de una pregunta y las filas de una matriz: las dos son listas
// de `KapiFormOption`, así que son las mismas.
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormOption, KapiFormQuestion, KapiFormText, KapiQuestionnaire } from "../model";
import { trimFormSpace } from "../unicodeLogic";
import { itemsOf, settle, without } from "./dependentsLogic";
import {
  changed,
  findQuestion,
  idsOf,
  indexOfId,
  insertAt,
  isRecord,
  moveAt,
  nearestId,
  patchRecord,
  refuse,
  replaceAt,
  withQuestion
} from "./draftLogic";
import type { Located } from "./draftLogic";
import { fieldMeaning } from "./fieldsLogic";
import { nextId } from "./idLogic";
import type {
  KapiBuilderChange,
  KapiBuilderCreated,
  KapiBuilderList,
  KapiBuilderOptions,
  KapiBuilderTarget
} from "./types";

const optionTarget = ({ questionId, list }: KapiBuilderList, optionId: string): KapiBuilderTarget => ({
  kind: "option",
  questionId,
  list,
  optionId
});

const withItems = (
  questionnaire: KapiQuestionnaire,
  found: Located,
  list: KapiBuilderList["list"],
  items: readonly unknown[]
): KapiQuestionnaire =>
  withQuestion(questionnaire, found, { ...found.question, [list]: [...items] } as KapiFormQuestion);

/** Si a esa pregunta se le pueden agregar: su tipo tiene la lista y, en una matriz, las columnas no son una escala. */
const takesItems = (question: KapiFormQuestion, list: KapiBuilderList["list"]): boolean =>
  fieldMeaning(question.type, list) !== undefined &&
  !(question.type === "matrix" && list === "options" && isRecord(question.scale));

const addItems = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  labels: readonly KapiFormText[],
  index: number | undefined,
  options: KapiBuilderOptions
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, where.questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  if (labels.length === 0 || !takesItems(found.question, where.list))
    return refuse(questionnaire, "not_applicable");
  const items = itemsOf(found.question, where.list);
  const kind = where.list === "rows" ? "row" : "option";
  const taken = idsOf(items);
  // Reservado de entrada: `nextId` no tiene que copiar los usados por cada línea de un pegado largo.
  if (kind === "option") taken.add(KAPI_FORM_OTHER_ID);
  const added = labels.map((label): KapiFormOption => {
    const id = nextId(kind, taken, options.createId);
    taken.add(id);
    return { id, label };
  });
  const last = added[added.length - 1] as KapiFormOption;
  return changed(
    withItems(questionnaire, found, where.list, insertAt(items, index, added)),
    optionTarget(where, last.id),
    added.map(({ id }): KapiBuilderCreated => ({ kind, id }))
  );
};

/** Agrega una opción o una fila en una posición. Sin `index`, al final; sin `label`, en blanco. */
export const addOption = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  item: { label?: KapiFormText | undefined; index?: number | undefined } = {},
  options: KapiBuilderOptions = {}
): KapiBuilderChange => addItems(questionnaire, where, [item.label ?? ""], item.index, options);

/** Agrega una opción o una fila por cada línea escrita de un texto pegado. El foco va a la última. Con
 * `write` se elige cómo se guarda cada línea, por ejemplo en qué idioma. */
export const pasteOptions = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  text: string,
  place: { index?: number | undefined; write?: ((line: string) => KapiFormText) | undefined } = {},
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const lines = text.split(/\r\n|\r|\n/).map(trimFormSpace);
  return addItems(
    questionnaire,
    where,
    lines.filter((line) => line !== "").map((line) => place.write?.(line) ?? line),
    place.index,
    options
  );
};

/** Busca una opción o una fila. */
const locate = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  optionId: string
): { found: Located; items: readonly unknown[]; index: number } | null => {
  const found = findQuestion(questionnaire, where.questionId);
  if (found === undefined) return null;
  const items = itemsOf(found.question, where.list);
  const index = indexOfId(items, optionId);
  return index === -1 ? null : { found, items, index };
};

/** Lleva una opción o una fila a una posición, contada en el orden que resulta. */
export const moveOption = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  optionId: string,
  index: number
): KapiBuilderChange => {
  const at = locate(questionnaire, where, optionId);
  if (at === null) return refuse(questionnaire, "not_found");
  const next = moveAt(at.items, at.index, index);
  return changed(
    next === at.items ? questionnaire : withItems(questionnaire, at.found, where.list, next),
    optionTarget(where, optionId)
  );
};

/** Sube (`-1`) o baja (`1`) una opción o una fila un lugar. */
export const shiftOption = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  optionId: string,
  offset: -1 | 1
): KapiBuilderChange => {
  const at = locate(questionnaire, where, optionId);
  if (at === null) return refuse(questionnaire, "not_found");
  const index = at.index + offset;
  if (index < 0 || index >= at.items.length) return refuse(questionnaire, "edge");
  return moveOption(questionnaire, where, optionId, index);
};

/** Cambia el texto, la imagen o `fixed` de una opción o una fila. Con `undefined`, la propiedad se quita. */
export const updateOption = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  optionId: string,
  patch: { [K in Exclude<keyof KapiFormOption, "id">]?: KapiFormOption[K] | undefined }
): KapiBuilderChange => {
  const at = locate(questionnaire, where, optionId);
  if (at === null) return refuse(questionnaire, "not_found");
  const item = at.items[at.index] as KapiFormOption;
  const next = patchRecord(item, patch, (key) => key !== "id");
  if (next === item) return changed(questionnaire, null);
  return changed(withItems(questionnaire, at.found, where.list, replaceAt(at.items, at.index, next)), null);
};

/** Quita una opción o una fila, y las condiciones que miraban esa opción. */
export const removeOption = (
  questionnaire: KapiQuestionnaire,
  where: KapiBuilderList,
  optionId: string
): KapiBuilderChange => {
  const at = locate(questionnaire, where, optionId);
  if (at === null) return refuse(questionnaire, "not_found");
  const next = settle(questionnaire, without(questionnaire, { kind: "option", ...where, optionId }));
  const near = nearestId(
    at.items.filter((_, i) => i !== at.index),
    at.index
  );
  const focus: KapiBuilderTarget =
    near === undefined ? { kind: "question", questionId: where.questionId } : optionTarget(where, near);
  return changed(next.questionnaire, focus, [], next.removed);
};
