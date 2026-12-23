// Las reglas de visibilidad en el armador: qué puede mirar una condición, cómo se compara, cómo se
// edita y cuáles dejaron de servir. Qué es válido lo deciden `KAPI_FORM_OPERATORS_BY_TYPE` y
// `validateQuestionnaire`; acá no hay una segunda copia de esas reglas.
import { KAPI_FORM_OPERATORS_BY_TYPE } from "../model";
import type {
  KapiFormCondition,
  KapiFormOperator,
  KapiFormQuestion,
  KapiFormQuestionType,
  KapiFormRule,
  KapiFormSchemaIssueCode,
  KapiFormSection,
  KapiQuestionnaire
} from "../model";
import { readOwn } from "../own";
import { validateQuestionnaire } from "../schemaLogic";
import { orphanedConditions, withConditions, without } from "./dependentsLogic";
import type { KapiBuilderConditionRef } from "./dependentsLogic";
import {
  changed,
  conditionsOf,
  findOwner,
  findQuestion,
  indexOfId,
  isRecord,
  isRepeated,
  parseIssuePath,
  patchRecord,
  questionsOf,
  refuse,
  removeAt,
  replaceAt,
  sectionsOf,
  withRule
} from "./draftLogic";
import type { KapiBuilderChange, KapiBuilderOptionTarget, KapiBuilderOwner } from "./types";

/** Las comparaciones que sirven para un tipo de pregunta, en el orden en que se ofrecen. */
export const listConditionOperators = (type: KapiFormQuestionType): readonly KapiFormOperator[] =>
  readOwn(KAPI_FORM_OPERATORS_BY_TYPE, type) ?? [];

/**
 * Qué se escribe como valor de una condición: un texto, un número, una fecha, `"yes"` o `"no"`, el
 * id de una opción, o nada.
 */
export type KapiBuilderValueKind = "none" | "text" | "number" | "date" | "yes_no" | "option";

/** Qué clase de valor lleva una comparación contra una pregunta de ese tipo. */
export const conditionValueKind = (
  type: KapiFormQuestionType,
  operator: KapiFormOperator
): KapiBuilderValueKind => {
  if (operator === "answered" || !listConditionOperators(type).includes(operator)) return "none";
  switch (type) {
    case "number":
    case "scale":
      return "number";
    case "date":
      return "date";
    case "yes_no":
      return "yes_no";
    case "single_choice":
    case "multiple_choice":
      return "option";
    default:
      return "text";
  }
};

/**
 * Las preguntas que puede mirar una condición de esa pregunta o sección, en orden: las anteriores
 * que se responden y, de las repetidas, sólo las de la misma sección. Si la sección mezcla sus
 * preguntas, las suyas tampoco: ahí «anterior» no vale.
 */
export const listConditionQuestions = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner
): KapiFormQuestion[] => {
  const sections = sectionsOf(questionnaire);
  const found = owner.kind === "question" ? findQuestion(questionnaire, owner.questionId) : undefined;
  const last = owner.kind === "section" ? indexOfId(sections, owner.sectionId) : (found?.sectionIndex ?? -1);
  if (last === -1) return [];
  const earlier = sections
    .slice(0, last)
    .flatMap((section) => (isRecord(section) && !isRepeated(section) ? questionsOf(section) : []));
  const own =
    found === undefined || found.section.shuffleQuestions === true
      ? []
      : questionsOf(found.section).slice(0, found.index);
  return [...earlier, ...own].filter(
    (question) => isRecord(question) && listConditionOperators(question.type).length > 0
  );
};

/** Agrega una condición al final. Sin `condition`, mira la pregunta más cercana con su primera comparación. */
export const addCondition = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  options: {
    /** La condición. */
    condition?: KapiFormCondition | undefined;
    /** Cuántas puede tener una regla. Sin valor, no hay máximo. */
    max?: number | undefined;
  } = {}
): KapiBuilderChange => {
  const holder = findOwner(questionnaire, owner);
  if (holder === undefined) return refuse(questionnaire, "not_found");
  const conditions = conditionsOf(holder.visibleIf);
  if (options.max !== undefined && conditions.length >= options.max) return refuse(questionnaire, "limit");
  let condition = options.condition;
  if (condition === undefined) {
    const closest = listConditionQuestions(questionnaire, owner).pop();
    const operator = closest === undefined ? undefined : listConditionOperators(closest.type)[0];
    if (closest === undefined || operator === undefined) return refuse(questionnaire, "not_applicable");
    condition = { question: closest.id, operator };
  }
  return changed(withConditions(questionnaire, owner, holder.visibleIf, [...conditions, condition]), {
    kind: "condition",
    owner,
    index: conditions.length
  });
};

/** Si el valor de una condición es una respuesta posible de esa pregunta, según `validateQuestionnaire`. */
const valueFits = (question: KapiFormQuestion, condition: KapiFormCondition): boolean => {
  const visibleIf: KapiFormRule = { combine: "all", conditions: [condition] };
  const questions: KapiFormQuestion[] = [question, { id: "r", type: "info", title: "", visibleIf }];
  return !validateQuestionnaire({
    schemaVersion: 1,
    title: "",
    sections: [{ id: "s", title: "", questions }]
  }).some((issue) => issue.code === "invalid_value");
};

/** La condición después de cambiar de pregunta o de comparación: lo que ya no corresponde se va. */
const refit = (
  questionnaire: KapiQuestionnaire,
  before: KapiFormCondition,
  patch: Partial<KapiFormCondition>,
  next: KapiFormCondition
): KapiFormCondition => {
  const question = findQuestion(questionnaire, next.question)?.question;
  if (question === undefined) return next;
  const moved = next.question !== before.question;
  const operators = listConditionOperators(question.type);
  const [first] = operators;
  let fitted = next;
  if (moved && patch.operator === undefined && first !== undefined && !operators.includes(next.operator))
    fitted = { ...next, operator: first };
  const kind = conditionValueKind(question.type, fitted.operator);
  if (kind === "none") return patchRecord(fitted, { value: undefined });
  if (!moved || patch.value !== undefined) return fitted;
  const previous = findQuestion(questionnaire, before.question)?.question;
  const sameKind = previous !== undefined && conditionValueKind(previous.type, before.operator) === kind;
  return sameKind && (kind !== "option" || valueFits(question, fitted))
    ? fitted
    : patchRecord(fitted, { value: undefined });
};

/**
 * Cambia la pregunta, la comparación o el valor de una condición. Al cambiar de pregunta conserva la
 * comparación y el valor si le sirven a la nueva; un valor a medio escribir se guarda como está.
 */
export const updateCondition = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  index: number,
  patch: Partial<KapiFormCondition>
): KapiBuilderChange => {
  const rule = findOwner(questionnaire, owner)?.visibleIf;
  const conditions = conditionsOf(rule);
  if (conditions[index] === undefined) return refuse(questionnaire, "not_found");
  const before = (isRecord(conditions[index]) ? conditions[index] : {}) as KapiFormCondition;
  const patched = patchRecord(before, patch);
  if (patched === before) return changed(questionnaire, null);
  const next = refit(questionnaire, before, patch, patched);
  return changed(withConditions(questionnaire, owner, rule, replaceAt(conditions, index, next)), null);
};

/** Quita una condición. Con la última se va la regla. */
export const removeCondition = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  index: number
): KapiBuilderChange => {
  const rule = findOwner(questionnaire, owner)?.visibleIf;
  const conditions = conditionsOf(rule);
  if (conditions[index] === undefined) return refuse(questionnaire, "not_found");
  const left = removeAt(conditions, index);
  return changed(
    withConditions(questionnaire, owner, rule, left),
    left.length === 0 ? owner : { kind: "condition", owner, index: Math.min(index, left.length - 1) }
  );
};

/** Cambia entre «todas» y «alguna». */
export const setConditionCombine = (
  questionnaire: KapiQuestionnaire,
  owner: KapiBuilderOwner,
  combine: KapiFormRule["combine"]
): KapiBuilderChange => {
  const rule = findOwner(questionnaire, owner)?.visibleIf;
  if (!isRecord(rule)) return refuse(questionnaire, "not_found");
  const next = patchRecord(rule, { combine });
  return changed(next === rule ? questionnaire : withRule(questionnaire, owner, next), null);
};

/**
 * Qué le pasa a una condición:
 *
 * - `missing`: la pregunta que mira no existe;
 * - `later`: existe, y no está antes;
 * - `repeated`: está en una sección repetida, y se la mira desde afuera;
 * - `not_answerable`: es un bloque informativo;
 * - `operator`: esa comparación no sirve para su tipo;
 * - `value`: el valor no es una respuesta posible;
 * - `malformed`: la regla o la condición no tienen forma.
 */
export type KapiBuilderConditionTrouble =
  "missing" | "later" | "repeated" | "not_answerable" | "operator" | "value" | "malformed";

/** Una condición que no sirve. */
export type KapiBuilderConditionProblem = {
  /** De quién es la regla. */
  owner: KapiBuilderOwner;
  /** La posición de la condición, o `null` si el problema es de la regla. */
  index: number | null;
  /** Qué le pasa. */
  problem: KapiBuilderConditionTrouble;
  /** El código de `validateQuestionnaire`. */
  code: KapiFormSchemaIssueCode;
};

const TROUBLES: Partial<Record<KapiFormSchemaIssueCode, KapiBuilderConditionTrouble>> = {
  other_repeated_section: "repeated",
  invalid_operator: "operator",
  invalid_value: "value"
};

/** Las condiciones que no sirven, en orden. Son las que encuentra `validateQuestionnaire`: acá se dice de quién son y por qué. */
export const listConditionProblems = (questionnaire: KapiQuestionnaire): KapiBuilderConditionProblem[] => {
  const problems: KapiBuilderConditionProblem[] = [];
  for (const { path, code } of validateQuestionnaire(questionnaire)) {
    const place = parseIssuePath(path);
    const rule = /^visibleIf(?:\.conditions\[(\d+)\])?/.exec(place?.rest ?? "");
    if (place === null || rule === null) continue;
    const section = sectionsOf(questionnaire)[place.section] as KapiFormSection;
    const question =
      place.question === null ? undefined : (questionsOf(section)[place.question] as KapiFormQuestion);
    const index = rule[1] === undefined ? null : Number(rule[1]);
    let problem = TROUBLES[code] ?? "malformed";
    if (code === "unknown_question") {
      const condition = conditionsOf((question ?? section).visibleIf)[index ?? -1];
      const target = findQuestion(questionnaire, condition?.question ?? "")?.question;
      if (target === undefined) problem = "missing";
      else problem = listConditionOperators(target.type).length === 0 ? "not_answerable" : "later";
    }
    const owner: KapiBuilderOwner =
      question === undefined
        ? { kind: "section", sectionId: section.id }
        : { kind: "question", questionId: question.id };
    problems.push({ owner, index, problem, code });
  }
  return problems;
};

/**
 * Las condiciones que se irían al quitar algo, para avisar cuántas antes de hacerlo. Las que están
 * adentro de lo que se quita no cuentan. «Otro» es la opción `other`. Una fila no tiene nunca: una
 * condición sólo puede mirar si la matriz se respondió.
 */
export const listDependents = (
  questionnaire: KapiQuestionnaire,
  target: KapiBuilderOwner | KapiBuilderOptionTarget
): KapiBuilderConditionRef[] => orphanedConditions(questionnaire, without(questionnaire, target));
