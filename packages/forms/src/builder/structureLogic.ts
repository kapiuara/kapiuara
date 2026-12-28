// Las operaciones sobre secciones y preguntas. Ninguna modifica lo que recibe ni lanza con un
// borrador incompleto, y todas devuelven un `KapiBuilderChange`.
import { KAPI_FORM_MAX_QUESTIONS } from "../model";
import type { KapiFormQuestion, KapiFormQuestionType, KapiFormSection, KapiQuestionnaire } from "../model";
import { settle, without } from "./dependentsLogic";
import {
  allQuestions,
  changed,
  findQuestion,
  idsOf,
  indexOfId,
  insertAt,
  isRecord,
  isRepeated,
  moveAt,
  nearestId,
  patchRecord,
  questionsOf,
  refuse,
  removeAt,
  replaceAt,
  sectionsOf,
  withQuestion,
  withQuestions,
  withSections
} from "./draftLogic";
import { acceptsField, isQuestionType, requiredFields } from "./fieldsLogic";
import { nextId } from "./idLogic";
import { moveLockReason, repeatLockReason } from "./lockLogic";
import { lastOfNest, nestSections } from "../nestLogic";
import type {
  KapiBuilderChange,
  KapiBuilderCreated,
  KapiBuilderOptions,
  KapiBuilderQuestionnairePatch,
  KapiBuilderQuestionPatch,
  KapiBuilderSectionPatch,
  KapiBuilderTarget
} from "./types";

const sectionTarget = (sectionId: string): KapiBuilderTarget => ({ kind: "section", sectionId });
const questionTarget = (questionId: string): KapiBuilderTarget => ({ kind: "question", questionId });

/** Cuántas preguntas hay, contadas como las cuenta `validateQuestionnaire`. */
const countQuestions = (questionnaire: KapiQuestionnaire): number =>
  sectionsOf(questionnaire).reduce((sum, section) => sum + questionsOf(section).length, 0);

/** Cambia el título o la descripción del cuestionario. */
export const updateQuestionnaire = (
  questionnaire: KapiQuestionnaire,
  patch: KapiBuilderQuestionnairePatch
): KapiBuilderChange =>
  changed(
    patchRecord(questionnaire, patch, (key) => key === "title" || key === "description"),
    null
  );

/** Agrega una sección vacía en una posición. Sin `index`, al final. */
export const addSection = (
  questionnaire: KapiQuestionnaire,
  place: { index?: number | undefined } = {},
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const id = nextId("section", idsOf(sections), options.createId);
  const next = insertAt(sections, place.index, [{ id, title: "", questions: [] }]);
  return changed(withSections(questionnaire, next), sectionTarget(id), [{ kind: "section", id }]);
};

/** Cambia los ids de preguntas que nombra un valor: en las condiciones y en las plantillas `{{id}}`. */
const renameReferences = (value: unknown, ids: ReadonlyMap<string, string>): unknown => {
  if (typeof value === "string")
    return value.replace(/\{\{\s*([^{}\s]+)\s*\}\}/g, (whole, id: string) => {
      const copy = ids.get(id);
      return copy === undefined ? whole : `{{${copy}}}`;
    });
  if (Array.isArray(value)) return value.map((item) => renameReferences(item, ids));
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      key === "question" && typeof item === "string" ? (ids.get(item) ?? item) : renameReferences(item, ids)
    ])
  );
};

/**
 * Duplica una sección, debajo de ella, con ids nuevos para la copia y para sus preguntas. Lo que
 * una pregunta miraba o citaba dentro de la sección pasa a la copia; lo de afuera sigue igual.
 */
export const duplicateSection = (
  questionnaire: KapiQuestionnaire,
  sectionId: string,
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const index = indexOfId(sections, sectionId);
  const section = sections[index];
  if (section === undefined) return refuse(questionnaire, "not_found");
  if (countQuestions(questionnaire) + questionsOf(section).length > KAPI_FORM_MAX_QUESTIONS)
    return refuse(questionnaire, "limit");
  const id = nextId("section", idsOf(sections), options.createId);
  const created: KapiBuilderCreated[] = [{ kind: "section", id, copiedFrom: sectionId }];
  const taken = idsOf(allQuestions(questionnaire));
  const questions = questionsOf(section).map((question) => {
    if (!isRecord(question)) return question;
    const copyId = nextId("question", taken, options.createId);
    taken.add(copyId);
    created.push({ kind: "question", id: copyId, copiedFrom: question.id });
    return { ...question, id: copyId };
  });
  const copies = new Map(created.slice(1).map((item) => [item.copiedFrom ?? "", item.id]));
  const own = questions.map((question) => renameReferences(question, copies) as typeof question);
  const next = insertAt(sections, lastOfNest(nestSections(sections), index) + 1, [
    { ...section, id, questions: own }
  ]);
  return changed(withSections(questionnaire, next), sectionTarget(id), created);
};

/** Lleva una sección a una posición, contada en el orden que resulta. */
export const moveSection = (
  questionnaire: KapiQuestionnaire,
  sectionId: string,
  index: number
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const from = indexOfId(sections, sectionId);
  if (from === -1) return refuse(questionnaire, "not_found");
  const next = moveAt(sections, from, index);
  return changed(
    next === sections ? questionnaire : withSections(questionnaire, next),
    sectionTarget(sectionId)
  );
};

/** Sube (`-1`) o baja (`1`) una sección un lugar. */
export const shiftSection = (
  questionnaire: KapiQuestionnaire,
  sectionId: string,
  offset: -1 | 1
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const from = indexOfId(sections, sectionId);
  if (from === -1) return refuse(questionnaire, "not_found");
  if (sections[from + offset] === undefined) return refuse(questionnaire, "edge");
  return moveSection(questionnaire, sectionId, from + offset);
};

/** Quita una sección con sus preguntas, y las condiciones de afuera que miraban a alguna de ellas. */
export const removeSection = (questionnaire: KapiQuestionnaire, sectionId: string): KapiBuilderChange => {
  const index = indexOfId(sectionsOf(questionnaire), sectionId);
  if (index === -1) return refuse(questionnaire, "not_found");
  const next = settle(questionnaire, without(questionnaire, { kind: "section", sectionId }));
  const near = nearestId(sectionsOf(next.questionnaire), index);
  const focus: KapiBuilderTarget = near === undefined ? { kind: "questionnaire" } : sectionTarget(near);
  return changed(next.questionnaire, focus, [], next.removed);
};

/**
 * Cambia propiedades de una sección. Empezar o dejar de repetirla se impide si una de sus preguntas
 * tiene fijo ese lugar.
 */
export const updateSection = (
  questionnaire: KapiQuestionnaire,
  sectionId: string,
  patch: KapiBuilderSectionPatch,
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const index = indexOfId(sections, sectionId);
  const section = sections[index];
  if (section === undefined) return refuse(questionnaire, "not_found");
  const next: KapiFormSection = patchRecord(section, patch, (key) => key !== "id" && key !== "questions");
  if (next === section) return changed(questionnaire, null);
  if (isRepeated(next) !== isRepeated(section)) {
    const reason = repeatLockReason(questionnaire, sectionId, options.locks);
    if (reason !== null) return refuse(questionnaire, "locked", reason);
  }
  const updated = replaceAt(sections, index, next);
  // Con otra lista, lo que va adentro apunta a elementos que ya no están y no se preguntaría nunca:
  // vuelve a ser una sección repetida común.
  const moved = section.repeatFor?.list !== next.repeatFor?.list && isRepeated(next);
  return changed(withSections(questionnaire, moved ? updated.map(leaveNest(sectionId)) : updated), null);
};

/** Saca de `outerId` a la sección que va directamente dentro de ella. */
const leaveNest =
  (outerId: string) =>
  (section: KapiFormSection): KapiFormSection => {
    if (!isRecord(section) || section.repeatFor?.within?.section !== outerId) return section;
    const { within: _, ...repeatFor } = section.repeatFor;
    return { ...section, repeatFor };
  };

/** Dónde y de qué tipo es una pregunta nueva. */
export type KapiBuilderNewQuestion = {
  /** La sección. */
  sectionId: string;
  /** El tipo. */
  type: KapiFormQuestionType;
  /** La posición en la sección. Sin valor, al final. */
  index?: number | undefined;
};

/** Agrega una pregunta sin título, con lo mínimo que pide su tipo. */
export const addQuestion = (
  questionnaire: KapiQuestionnaire,
  { sectionId, type, index }: KapiBuilderNewQuestion,
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const sections = sectionsOf(questionnaire);
  const sectionIndex = indexOfId(sections, sectionId);
  if (sectionIndex === -1) return refuse(questionnaire, "not_found");
  if (!isQuestionType(type)) return refuse(questionnaire, "not_applicable");
  if (countQuestions(questionnaire) >= KAPI_FORM_MAX_QUESTIONS) return refuse(questionnaire, "limit");
  const id = nextId("question", idsOf(allQuestions(questionnaire)), options.createId);
  const question = { id, type, title: "", ...requiredFields(type) } as KapiFormQuestion;
  const questions = insertAt(questionsOf(sections[sectionIndex] as KapiFormSection), index, [question]);
  return changed(withQuestions(questionnaire, sectionIndex, questions), questionTarget(id), [
    { kind: "question", id }
  ]);
};

/**
 * Duplica una pregunta justo debajo, con un id nuevo. Sus opciones conservan los suyos (son únicos
 * dentro de cada pregunta) y sus condiciones siguen mirando lo mismo.
 */
export const duplicateQuestion = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  if (countQuestions(questionnaire) >= KAPI_FORM_MAX_QUESTIONS) return refuse(questionnaire, "limit");
  const id = nextId("question", idsOf(allQuestions(questionnaire)), options.createId);
  const questions = insertAt(questionsOf(found.section), found.index + 1, [{ ...found.question, id }]);
  return changed(withQuestions(questionnaire, found.sectionIndex, questions), questionTarget(id), [
    { kind: "question", id, copiedFrom: questionId }
  ]);
};

/**
 * Lleva una pregunta a una sección y una posición, contada en el orden que resulta (sin `index`, al
 * final). Una condición que queda mirando hacia adelante no se corrige: la informa
 * `listConditionProblems`.
 */
export const moveQuestion = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  to: { sectionId: string; index?: number | undefined },
  options: KapiBuilderOptions = {}
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  const target = indexOfId(sectionsOf(questionnaire), to.sectionId);
  if (found === undefined || target === -1) return refuse(questionnaire, "not_found");
  const focus = questionTarget(questionId);
  const questions = questionsOf(found.section);
  if (target === found.sectionIndex) {
    const next = moveAt(questions, found.index, to.index);
    return changed(next === questions ? questionnaire : withQuestions(questionnaire, target, next), focus);
  }
  const reason = moveLockReason(questionnaire, questionId, to.sectionId, options.locks);
  if (reason !== null) return refuse(questionnaire, "locked", reason);
  const taken = withQuestions(questionnaire, found.sectionIndex, removeAt(questions, found.index));
  const destination = questionsOf(sectionsOf(taken)[target] as KapiFormSection);
  return changed(withQuestions(taken, target, insertAt(destination, to.index, [found.question])), focus);
};

/** Sube (`-1`) o baja (`1`) una pregunta un lugar, dentro de su sección. */
export const shiftQuestion = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  offset: -1 | 1
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  const index = found.index + offset;
  if (index < 0 || index >= questionsOf(found.section).length) return refuse(questionnaire, "edge");
  return moveQuestion(questionnaire, questionId, { sectionId: found.section.id, index });
};

/** Quita una pregunta y las condiciones que la miraban. */
export const removeQuestion = (questionnaire: KapiQuestionnaire, questionId: string): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  const next = settle(questionnaire, without(questionnaire, { kind: "question", questionId }));
  const near = nearestId(removeAt(questionsOf(found.section), found.index), found.index);
  const focus = near === undefined ? sectionTarget(found.section.id) : questionTarget(near);
  return changed(next.questionnaire, focus, [], next.removed);
};

/**
 * Cambia propiedades de una pregunta. No cambia el id ni el tipo (para eso, `changeQuestionType`) e
 * ignora un campo que es de otro tipo. Si se va «Otro» o alguna opción, se van también las
 * condiciones que la miraban.
 */
export const updateQuestion = (
  questionnaire: KapiQuestionnaire,
  questionId: string,
  patch: KapiBuilderQuestionPatch
): KapiBuilderChange => {
  const found = findQuestion(questionnaire, questionId);
  if (found === undefined) return refuse(questionnaire, "not_found");
  const { question } = found;
  const next = patchRecord(question, patch, (key) => acceptsField(question.type, key));
  if (next === question) return changed(questionnaire, null);
  const settled = settle(questionnaire, withQuestion(questionnaire, found, next));
  return changed(settled.questionnaire, null, [], settled.removed);
};
