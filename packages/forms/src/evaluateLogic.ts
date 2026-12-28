// El evaluador: recorre el cuestionario en orden y decide qué se muestra, qué está mal y qué se
// guarda. Es la única fuente de esas tres respuestas; el recorrido en React sólo las dibuja.
//
// Las reglas están fijadas por los casos de `testdata/logic`, que también corre cualquier backend
// que valide los mismos cuestionarios. Cambiar algo acá es cambiar primero un caso.
import { checkFormAnswer } from "./answerLogic";
import { nestSections } from "./nestLogic";
import { readOwn, writeOwn } from "./own";
import { lowerFormText, trimFormSpace } from "./unicodeLogic";
import type {
  KapiFormAnswers,
  KapiFormCondition,
  KapiFormError,
  KapiFormEvaluation,
  KapiFormLists,
  KapiFormMode,
  KapiFormProgress,
  KapiFormQuestion,
  KapiFormRepeatedAnswers,
  KapiFormRule,
  KapiFormSection,
  KapiFormSectionProgress,
  KapiFormStep,
  KapiFormValue,
  KapiFormVisibleItem,
  KapiQuestionnaire
} from "./model";

type Answers = Record<string, KapiFormValue>;

/**
 * La clave de una pregunta visible: su id, o `id@elemento` dentro de una sección repetida. Es la
 * clave de `numbering` y la forma en que los casos de contrato nombran una pregunta.
 */
export const formItemKey = (questionId: string, elementId?: string | null): string =>
  elementId === undefined || elementId === null ? questionId : `${questionId}@${elementId}`;

/** Un número decimal escrito con punto. Nada de espacios, hexadecimales ni `Infinity`. */
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/** El valor de una condición como número, o `null` si no lo es. */
export const parseFormNumber = (text: string | undefined): number | null => {
  if (text === undefined || !DECIMAL.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
};

/** Orden por punto de código, no por unidad UTF-16: el mismo que da comparar los bytes en UTF-8. */
const compareText = (a: string, b: string): number => {
  if (a === b) return 0;
  const left = [...a];
  const right = [...b];
  const shared = Math.min(left.length, right.length);
  for (let i = 0; i < shared; i++) {
    const diff = (left[i]?.codePointAt(0) ?? 0) - (right[i]?.codePointAt(0) ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return left.length < right.length ? -1 : left.length > right.length ? 1 : 0;
};

/** Evalúa un operador contra una respuesta que existe y es válida. */
const holds = (
  condition: KapiFormCondition,
  question: KapiFormQuestion | undefined,
  v: KapiFormValue
): boolean => {
  if (condition.operator === "answered") return true;
  const value = condition.value ?? "";
  if (question?.type === "multiple_choice") {
    return condition.operator === "contains" && (v.options ?? []).includes(value);
  }
  let order: number;
  if (v.number !== undefined) {
    const n = parseFormNumber(value);
    if (n === null) return false;
    order = v.number < n ? -1 : v.number > n ? 1 : 0;
  } else if (v.date !== undefined) order = compareText(v.date, value);
  else if (v.yesNo !== undefined) order = compareText(v.yesNo ? "yes" : "no", value);
  else if (v.option !== undefined) order = compareText(v.option, value);
  else if (v.text !== undefined) {
    // El texto guardado ya está sin espacios a los costados; el valor de la regla se recorta acá.
    // Los dos, con las reglas de Go y no con `trim()` ni `toLowerCase()` (ver `unicodeLogic`).
    const answer = lowerFormText(v.text);
    const wanted = lowerFormText(trimFormSpace(value));
    if (condition.operator === "contains") return answer.includes(wanted);
    order = compareText(answer, wanted);
  } else return false;
  switch (condition.operator) {
    case "is":
      return order === 0;
    case "is_not":
      return order !== 0;
    case "gte":
      return order >= 0;
    case "lte":
      return order <= 0;
    default:
      return false;
  }
};

/**
 * Si una regla se cumple. Lee sólo respuestas válidas y visibles: primero las del mismo elemento
 * (`own`), después las de las secciones que no se repiten (`general`). Sin respuesta, toda
 * comparación es falsa, `is_not` incluida.
 */
const passes = (
  rule: KapiFormRule | undefined,
  questions: ReadonlyMap<string, KapiFormQuestion>,
  own: Answers,
  general: Answers | null
): boolean => {
  const conditions = rule?.conditions ?? [];
  if (conditions.length === 0) return true;
  const one = (condition: KapiFormCondition): boolean => {
    const answer = readOwn(own, condition.question) ?? readOwn(general, condition.question);
    return answer !== undefined && holds(condition, questions.get(condition.question), answer);
  };
  return rule?.combine === "any" ? conditions.some(one) : conditions.every(one);
};

/**
 * Evalúa lo que respondió una persona: qué se muestra, qué hay que corregir y qué se guarda.
 *
 * - Una pregunta oculta no se exige, y lo respondido en algo oculto se descarta.
 * - Una respuesta inválida no se guarda y no cuenta para las reglas de lo que viene después.
 * - Una sección repetida se evalúa una vez por elemento de su lista; sin lista, no se muestra.
 * - Una sección repetida dentro de otra va después de cada elemento que la contiene, con los suyos.
 * - El resultado no depende de ninguna mezcla: sale siempre en el orden del cuestionario.
 */
export const evaluateQuestionnaire = (
  questionnaire: KapiQuestionnaire,
  answers: KapiFormAnswers,
  lists?: KapiFormLists
): KapiFormEvaluation => {
  const visible: KapiFormVisibleItem[] = [];
  const errors: KapiFormError[] = [];
  const cleaned: KapiFormAnswers = { answers: {} };
  const numbering: Record<string, number> = {};
  const general = cleaned.answers;
  let lastNumber = 0;

  const sections = questionnaire.sections ?? [];
  const questions = new Map<string, KapiFormQuestion>();
  for (const section of sections)
    for (const question of section.questions ?? []) questions.set(question.id, question);

  const walk = (section: KapiFormSection, elementId: string | null, given: Answers, good: Answers): void => {
    const item: KapiFormVisibleItem = {
      sectionId: section.id,
      elementId,
      notApplicable: false,
      questionIds: []
    };
    for (const question of section.questions ?? []) {
      // `good` se va llenando a medida que se avanza: una regla sólo ve lo que quedó antes.
      if (!passes(question.visibleIf, questions, good, elementId === null ? null : general)) continue;
      item.questionIds.push(question.id);
      if (question.type === "info") continue;
      writeOwn(numbering, formItemKey(question.id, elementId), ++lastNumber);
      const check = checkFormAnswer(question, readOwn(given, question.id));
      const where = { sectionId: section.id, elementId, questionId: question.id };
      if (check.status === "valid") writeOwn(good, question.id, check.value);
      else if (check.status === "invalid") {
        errors.push(
          check.params === undefined
            ? { ...where, code: check.code }
            : { ...where, code: check.code, params: check.params }
        );
      } else if (question.required === true) errors.push({ ...where, code: "required" });
    }
    visible.push(item);
  };

  const nest = nestSections(sections);
  /** Una sección en su lugar. `parentId` es el elemento que la contiene, si va dentro de otra. */
  const place = (section: KapiFormSection, index: number, parentId: string | null): void => {
    // La regla de una sección nunca lee dentro de una sección repetida: sólo las respuestas generales.
    if (!passes(section.visibleIf, questions, general, null)) return;
    const repeat = section.repeatFor;
    if (repeat === undefined || repeat === null) {
      walk(section, null, answers.answers ?? {}, general);
      return;
    }
    for (const element of readOwn(lists, repeat.list) ?? []) {
      if (parentId !== null && readOwn(element.context, repeat.within?.key ?? "") !== parentId) continue;
      const given = readOwn(readOwn(answers.repeated, section.id), element.id);
      let kept: KapiFormRepeatedAnswers = {};
      if (given?.notApplicable === true && repeat.allowNotApplicable === true) {
        kept = { notApplicable: true };
        visible.push({ sectionId: section.id, elementId: element.id, notApplicable: true, questionIds: [] });
      } else {
        const good: Answers = {};
        walk(section, element.id, given?.answers ?? {}, good);
        if (Object.keys(good).length > 0) kept = { answers: good };
      }
      cleaned.repeated ??= {};
      let ofSection = readOwn(cleaned.repeated, section.id);
      if (ofSection === undefined) {
        ofSection = {};
        writeOwn(cleaned.repeated, section.id, ofSection);
      }
      writeOwn(ofSection, element.id, kept);
      // Lo que va dentro de un elemento salteado tampoco se pregunta.
      if (kept.notApplicable === true) continue;
      sections.forEach((inner, i) => {
        if (nest[i]?.parent === index) place(inner, i, element.id);
      });
    }
  };
  sections.forEach((section, i) => {
    if (nest[i]?.parent === null) place(section, i, null);
  });
  return { visible, errors, cleaned, numbering };
};

/**
 * El avance: cuántas preguntas visibles tienen una respuesta válida sobre cuántas se pueden
 * responder, en total y por sección. Los bloques informativos y los elementos salteados no suman.
 */
export const getFormProgress = (evaluation: KapiFormEvaluation): KapiFormProgress => {
  const sections: KapiFormSectionProgress[] = evaluation.visible.map((item) => {
    const kept =
      item.elementId === null
        ? evaluation.cleaned.answers
        : readOwn(readOwn(evaluation.cleaned.repeated, item.sectionId), item.elementId)?.answers;
    // Una pregunta se puede responder si tiene número: los bloques informativos no lo llevan.
    const answerable = item.questionIds.filter(
      (id) => readOwn(evaluation.numbering, formItemKey(id, item.elementId)) !== undefined
    );
    return {
      sectionId: item.sectionId,
      elementId: item.elementId,
      notApplicable: item.notApplicable,
      answered: answerable.filter((id) => readOwn(kept, id) !== undefined).length,
      answerable: answerable.length
    };
  });
  return {
    answered: sections.reduce((sum, section) => sum + section.answered, 0),
    answerable: sections.reduce((sum, section) => sum + section.answerable, 0),
    sections
  };
};

/**
 * Los pasos del recorrido. En modo `section`, uno por sección visible (una sección repetida da un
 * paso por elemento); en modo `question`, uno por pregunta visible. Un elemento salteado conserva
 * su paso, sin preguntas, para que la persona pueda volver atrás la decisión. Una sección visible
 * sin ninguna pregunta visible no da paso.
 */
export const listFormSteps = (evaluation: KapiFormEvaluation, mode: KapiFormMode): KapiFormStep[] => {
  const steps: KapiFormStep[] = [];
  for (const item of evaluation.visible) {
    const base = { sectionId: item.sectionId, elementId: item.elementId, notApplicable: item.notApplicable };
    if (item.notApplicable) steps.push({ ...base, questionIds: [] });
    else if (mode === "question")
      for (const id of item.questionIds) steps.push({ ...base, questionIds: [id] });
    else if (item.questionIds.length > 0) steps.push({ ...base, questionIds: [...item.questionIds] });
  }
  return steps;
};
