// Cambiar el tipo de una pregunta: conserva lo que le sirve al nuevo y suelta lo que era del
// anterior.
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormOption, KapiFormQuestion, KapiFormQuestionType, KapiQuestionnaire } from "../model";
import { changed, findQuestion, idsOf, isRecord, refuse, withQuestion } from "./draftLogic";
import { fieldMeaning, isQuestionType, requiredFields } from "./fieldsLogic";
import { nextId } from "./idLogic";
import { typeLockReason } from "./lockLogic";
import type { KapiBuilderChange, KapiBuilderCreated, KapiBuilderOptions } from "./types";

type Fields = Record<string, unknown>;

/** Lo que comparten una pregunta de escala y las columnas de una matriz. */
const SCALE_KEYS = ["from", "to", "fromLabel", "toLabel"];

const pickScale = (from: Fields): Fields =>
  Object.fromEntries(SCALE_KEYS.filter((key) => from[key] !== undefined).map((key) => [key, from[key]]));

const convert = (question: KapiFormQuestion, type: KapiFormQuestionType): Fields => {
  const from = question as unknown as Fields;
  const next: Fields = {};
  for (const [key, value] of Object.entries(from)) {
    const meaning = fieldMeaning(question.type, key);
    // Sin significado en el tipo anterior, es común a todos o el modelo no la conoce: se conserva.
    if (meaning === undefined || meaning === fieldMeaning(type, key)) next[key] = value;
  }
  next["type"] = type;
  if (type === "info") delete next["required"];
  if (question.type === "scale" && type === "matrix") next["scale"] = pickScale(from);
  if (question.type === "matrix" && type === "scale" && isRecord(question.scale))
    Object.assign(next, pickScale(question.scale));
  for (const [key, value] of Object.entries(requiredFields(type))) {
    if (key === "options" && isRecord(next["scale"])) continue;
    next[key] ??= value;
  }
  return next;
};

const isChoice = (type: string): boolean => type === "single_choice" || type === "multiple_choice";

/**
 * Cambia el tipo de una pregunta. Conserva título, ayuda, regla, si es obligatoria y todo campo que
 * signifique lo mismo en el tipo nuevo (las opciones, el rango de una escala y las columnas de una
 * matriz); un límite de valor no pasa a ser un límite de cantidad. Las condiciones que la miraban
 * quedan como estaban: si dejan de servir, las informa `listConditionProblems`.
 */
export const changeQuestionType = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  type: KapiFormQuestionType,
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  if (!isQuestionType(type)) return refuse(questionnaire, "not_applicable");
  const { question } = found;
  if (question.type === type) return changed(questionnaire, null);
  const reason = typeLockReason(questionId, options.locks);
  if (reason !== null) return refuse(questionnaire, "locked", reason);
  const next = convert(question, type);
  const created: KapiBuilderCreated[] = [];
  const items = next["options"];
  // `other` es un id cualquiera en una matriz o al ordenar, y está reservado en las de elegir.
  if (isChoice(type) && !isChoice(question.type) && Array.isArray(items)) {
    next["options"] = items.map((item: KapiFormOption) => {
      if (!isRecord(item) || item["id"] !== KAPI_FORM_OTHER_ID) return item;
      const id = nextId("option", idsOf(items), options.createId);
      created.push({ kind: "option", id, copiedFrom: KAPI_FORM_OTHER_ID });
      return { ...item, id };
    });
  }
  return changed(
    withQuestion(questionnaire, found, next as unknown as KapiFormQuestion),
    { kind: "question", questionId },
    created
  );
};
