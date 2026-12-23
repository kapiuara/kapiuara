// Interno: qué condiciones miran algo que deja de estar. Una sola cuenta para avisar antes de quitar
// y para quitar, así el número del aviso es siempre el que se quita.
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormCondition, KapiFormQuestion, KapiFormRule, KapiQuestionnaire } from "../model";
import {
  allQuestions,
  conditionsOf,
  findQuestion,
  idsOf,
  indexOfId,
  isRecord,
  listOf,
  questionsOf,
  removeAt,
  sectionsOf,
  withQuestion,
  withQuestions,
  withRule,
  withSections
} from "./draftLogic";
import type { KapiBuilderList, KapiBuilderOptionTarget, KapiBuilderOwner } from "./types";

/** Una condición, por el lugar que ocupa. */
export type KapiBuilderConditionRef = {
  /** De quién es la regla. */
  owner: KapiBuilderOwner;
  /** La posición de la condición en su regla. */
  index: number;
};

/** Las opciones o las filas de una pregunta, tal como vinieron. */
export const itemsOf = (question: KapiFormQuestion, list: KapiBuilderList["list"]): readonly unknown[] =>
  listOf((question as unknown as Record<string, readonly unknown[] | undefined>)[list]);

/** El cuestionario sin una sección, una pregunta o una opción, y sin tocar nada más. */
export const without = (
  questionnaire: KapiQuestionnaire,
  target: KapiBuilderOwner | KapiBuilderOptionTarget
): KapiQuestionnaire => {
  if (target.kind === "section") {
    const sections = sectionsOf(questionnaire);
    const index = indexOfId(sections, target.sectionId);
    return index === -1 ? questionnaire : withSections(questionnaire, removeAt(sections, index));
  }
  const found = findQuestion(questionnaire, target.questionId);
  if (found === undefined) return questionnaire;
  if (target.kind === "question")
    return withQuestions(
      questionnaire,
      found.sectionIndex,
      removeAt(questionsOf(found.section), found.index)
    );
  const items = itemsOf(found.question, target.list);
  const index = indexOfId(items, target.optionId);
  const question = { ...found.question } as Record<string, unknown>;
  if (index !== -1) question[target.list] = removeAt(items, index);
  else if (target.list === "options" && target.optionId === KAPI_FORM_OTHER_ID) delete question["other"];
  else return questionnaire;
  return withQuestion(questionnaire, found, question as unknown as KapiFormQuestion);
};

/**
 * Por id de pregunta, lo que una condición puede nombrar como valor: las opciones de una pregunta de
 * elegir, o `null` si no es de elegir. En un borrador dos preguntas pueden tener el mismo id: se suman.
 */
const choicesById = (questionnaire: KapiQuestionnaire): Map<string, Set<string> | null> => {
  const byId = new Map<string, Set<string> | null>();
  for (const question of allQuestions(questionnaire)) {
    if (typeof question.id !== "string") continue;
    const known = byId.get(question.id) ?? null;
    if (question.type !== "single_choice" && question.type !== "multiple_choice") {
      byId.set(question.id, known);
      continue;
    }
    const choices = new Set([...(known ?? []), ...idsOf(itemsOf(question, "options"))]);
    if (question.other === true) choices.add(KAPI_FORM_OTHER_ID);
    byId.set(question.id, choices);
  }
  return byId;
};

/** Si una condición mira algo que estaba en `before` y ya no está en `after`. */
const lostBetween = (
  before: KapiQuestionnaire,
  after: KapiQuestionnaire
): ((condition: KapiFormCondition) => boolean) => {
  const had = choicesById(before);
  const has = choicesById(after);
  return (condition) => {
    if (!isRecord(condition) || !had.has(condition.question)) return false;
    const now = has.get(condition.question);
    if (now === undefined) return true;
    const value = condition.value ?? "";
    // Si dejó de ser una pregunta de elegir, cambió de tipo: eso se informa y no se quita.
    if (condition.operator === "answered" || now === null) return false;
    return had.get(condition.question)?.has(value) === true && !now.has(value);
  };
};

/** Las condiciones de `after` que miran algo que se perdió desde `before`. */
export const orphanedConditions = (
  before: KapiQuestionnaire,
  after: KapiQuestionnaire
): KapiBuilderConditionRef[] => {
  const isLost = lostBetween(before, after);
  const refs: KapiBuilderConditionRef[] = [];
  const look = (owner: KapiBuilderOwner, rule: KapiFormRule | undefined): void =>
    conditionsOf(rule).forEach((condition, index) => {
      if (isLost(condition)) refs.push({ owner, index });
    });
  for (const section of sectionsOf(after)) {
    if (!isRecord(section)) continue;
    look({ kind: "section", sectionId: section.id }, section.visibleIf);
    for (const question of questionsOf(section))
      if (isRecord(question)) look({ kind: "question", questionId: question.id }, question.visibleIf);
  }
  return refs;
};

/** `after` sin las condiciones que se quedaron sin lo que miraban, y cuántas eran. */
export const settle = (
  before: KapiQuestionnaire,
  after: KapiQuestionnaire
): { questionnaire: KapiQuestionnaire; removed: number } => {
  const isLost = lostBetween(before, after);
  let removed = 0;
  const clean = <T extends { visibleIf?: KapiFormRule | undefined }>(owner: T): T => {
    if (!isRecord(owner)) return owner;
    const conditions = conditionsOf(owner.visibleIf);
    const kept = conditions.filter((condition) => !isLost(condition));
    if (kept.length === conditions.length) return owner;
    removed += conditions.length - kept.length;
    const { visibleIf, ...rest } = owner;
    // Una regla sin condiciones no es válida: sin ninguna, no hay regla.
    return (kept.length === 0 ? rest : { ...owner, visibleIf: { ...visibleIf, conditions: kept } }) as T;
  };
  const sections = sectionsOf(after).map((section) => {
    const next = clean(section);
    const questions = questionsOf(next).map(clean);
    return questions.some((question, i) => question !== questionsOf(next)[i]) ? { ...next, questions } : next;
  });
  return { questionnaire: removed === 0 ? after : withSections(after, sections), removed };
};

/** El cuestionario con las condiciones de una regla cambiadas. Sin ninguna, la regla se va. */
export const withConditions = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  rule: KapiFormRule | undefined,
  conditions: KapiFormCondition[]
): KapiQuestionnaire =>
  withRule(
    questionnaire,
    owner,
    conditions.length === 0 ? undefined : { ...rule, combine: rule?.combine ?? "all", conditions }
  );
