// La vista previa desde cualquier paso. El recorrido no deja pasar de lo que falta responder y no
// muestra lo que una condición oculta: acá se arma con qué respuestas de prueba se llega a un paso.
import { evaluateQuestionnaire, listFormSteps } from "../evaluateLogic";
import { KAPI_FORM_OTHER_ID } from "../model";
import type {
  KapiFormAnswers,
  KapiFormCondition,
  KapiFormListElement,
  KapiFormLists,
  KapiFormMode,
  KapiFormQuestion,
  KapiFormRule,
  KapiFormValue,
  KapiQuestionnaire
} from "../model";
import {
  conditionsOf,
  findQuestion,
  findSection,
  idsOf,
  isRecord,
  questionsOf,
  sectionsOf,
  withSections
} from "./draftLogic";
import { itemsOf } from "./dependentsLogic";
import { isQuestionType } from "./fieldsLogic";

/** Dónde empieza la prueba: una sección o una de sus preguntas. */
export type PreviewStart = { sectionId: string; questionId?: string | undefined };

/** Lo que necesita el recorrido para abrir en ese paso. */
export type PreviewPlan = {
  /** Las respuestas de prueba que hacen falta para llegar. */
  answers: KapiFormAnswers;
  /** El paso. */
  step: number;
  /** Si el paso pedido se ve. Si no, `step` es el primero. */
  reached: boolean;
};

const LISTS: Partial<Record<KapiFormQuestion["type"], readonly ("options" | "rows")[]>> = {
  single_choice: ["options"],
  multiple_choice: ["options"],
  ranking: ["options"],
  constant_sum: ["options"],
  matrix: ["rows", "options"]
};

/** Una regla sin lo que no es una condición. Sin forma de regla, no hay regla. */
const cleanRule = (rule: unknown): KapiFormRule | undefined =>
  isRecord(rule)
    ? ({ ...rule, conditions: conditionsOf(rule as KapiFormRule).filter(isRecord) } as KapiFormRule)
    : undefined;

/**
 * El cuestionario como lo puede dibujar el recorrido: sin entradas sin forma o de un tipo
 * desconocido, y con las listas que cada tipo necesita aunque estén vacías.
 */
export const previewable = (questionnaire: KapiQuestionnaire): KapiQuestionnaire =>
  withSections(
    questionnaire,
    sectionsOf(questionnaire)
      .filter(isRecord)
      .map((section) => ({
        ...section,
        title: section.title ?? "",
        visibleIf: cleanRule(section.visibleIf),
        questions: questionsOf(section).flatMap((question) => {
          if (!isRecord(question) || !isQuestionType(question.type)) return [];
          const next = {
            ...question,
            title: question.title ?? "",
            visibleIf: cleanRule(question.visibleIf)
          } as Record<string, unknown>;
          if (question.type === "matrix" && !isRecord(question.scale)) delete next["scale"];
          for (const list of LISTS[question.type] ?? [])
            if (list === "rows" || next["scale"] === undefined)
              next[list] = itemsOf(question, list).filter(isRecord);
          return [next as unknown as KapiFormQuestion];
        })
      }))
  );

/** El mismo cuestionario sin nada obligatorio: así el recorrido acepta empezar en cualquier paso. */
export const withoutRequired = (questionnaire: KapiQuestionnaire): KapiQuestionnaire =>
  withSections(
    questionnaire,
    sectionsOf(questionnaire).map((section) => ({
      ...section,
      questions: questionsOf(section).map(
        (question) => ({ ...question, required: undefined }) as KapiFormQuestion
      )
    }))
  );

/** Las listas de la app, y dos elementos de ejemplo para una que no trae ninguno. */
export const previewLists = (
  questionnaire: KapiQuestionnaire,
  lists: KapiFormLists,
  example: (position: number) => string
): KapiFormLists => {
  const all: KapiFormLists = { ...lists };
  for (const section of sectionsOf(questionnaire)) {
    const name = section.repeatFor?.list;
    if (name === undefined) continue;
    const given = all[name] ?? [];
    const within = section.repeatFor?.within ?? undefined;
    const outer = findSection(questionnaire, within?.section ?? "")?.repeatFor?.list;
    const parents = outer === undefined || outer === name ? [] : (all[outer] ?? []);
    const count = given.length === 0 && within !== undefined && parents.length > 0 ? parents.length : 2;
    const elements: KapiFormListElement[] =
      given.length > 0
        ? given
        : Array.from({ length: count }, (_, i) => ({ id: `example_${i + 1}`, label: example(i + 1) }));
    all[name] = elements;
    if (within === undefined || parents.length === 0) continue;
    const isGiven = (list: string | undefined) => list !== undefined && (lists[list] ?? []).length > 0;
    // Con las dos listas de la app no se toca nada: si no coinciden, el error es de sus datos y se tiene que ver.
    if (isGiven(name) && isGiven(outer)) continue;
    const ids = new Set<string | undefined>(parents.map(({ id }) => id));
    if (elements.some(({ context }) => ids.has(context?.[within.key]))) continue;
    // Ninguno apunta a uno que esté (alguna de las dos listas es de ejemplo): se reparten, para que se vean.
    all[name] = elements.map((element, i) => ({
      ...element,
      context: { ...element.context, [within.key]: parents[i % parents.length]!.id }
    }));
  }
  return all;
};

const idList = (question: KapiFormQuestion, list: "options" | "rows"): string[] => [
  ...idsOf(itemsOf(question, list))
];

/** Un valor elegido entre las opciones, con «Otro» completo. */
const chosen = (option: string): KapiFormValue =>
  option === KAPI_FORM_OTHER_ID ? { option, other: "…" } : { option };

/** Una respuesta cualquiera que sirva, para «respondió». */
const anyAnswer = (question: KapiFormQuestion): KapiFormValue | undefined => {
  switch (question.type) {
    case "short_text":
    case "long_text":
      return { text: "…" };
    case "number":
      return { number: question.min ?? question.max ?? 1 };
    case "scale":
      return { number: question.from };
    case "date":
      return { date: question.min ?? question.max ?? "2026-01-01" };
    case "yes_no":
      return { yesNo: true };
    case "single_choice": {
      const [first] = idList(question, "options");
      return chosen(first ?? KAPI_FORM_OTHER_ID);
    }
    case "multiple_choice":
      return { options: idList(question, "options").slice(0, Math.max(1, question.min ?? 1)) };
    case "ranking":
      return { order: idList(question, "options").slice(0, question.max) };
    case "constant_sum": {
      const [first] = idList(question, "options");
      return first === undefined ? undefined : { amounts: { [first]: question.total } };
    }
    case "matrix": {
      const [first] = idList(question, "options");
      const cell =
        question.scale !== undefined
          ? { number: question.scale.from }
          : question.multiple === true
            ? { options: [first ?? ""] }
            : { option: first };
      return { rows: Object.fromEntries(idList(question, "rows").map((row) => [row, cell])) };
    }
    case "file":
      return { files: [{ id: "example", name: "…" }] };
    case "consent":
      return { accepted: true };
    default:
      return undefined;
  }
};

/** El día que está a esa distancia de una fecha, o ella misma si no es una fecha. */
const dayFrom = (date: string, days: number): string => {
  const time = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(time) ? date : new Date(time + days * 86_400_000).toISOString().slice(0, 10);
};

/**
 * Respuestas que podrían cumplir esas condiciones. Alcanza con los valores que nombran, sus vecinos y
 * los límites de la pregunta: entre ellos está la respuesta, si la hay.
 */
const candidates = (
  question: KapiFormQuestion,
  conditions: readonly KapiFormCondition[]
): KapiFormValue[] => {
  const values = conditions.flatMap(({ value }) => (value === undefined ? [] : [value]));
  const usual = anyAnswer(question);
  const first = usual === undefined ? [] : [usual];
  switch (question.type) {
    case "yes_no":
      return [{ yesNo: true }, { yesNo: false }];
    case "number":
    case "scale":
      return [
        ...first,
        ...values.flatMap((value) => [0, 1, -1].map((by) => ({ number: Number(value) + by })))
      ].filter(({ number }) => number === undefined || Number.isFinite(number));
    case "date":
      return [...first, ...values.flatMap((value) => [0, 1, -1].map((by) => ({ date: dayFrom(value, by) })))];
    case "single_choice":
      return [
        ...idList(question, "options").map(chosen),
        ...(question.other === true ? [chosen(KAPI_FORM_OTHER_ID)] : [])
      ];
    case "multiple_choice": {
      const wanted = [...new Set(values)];
      const others = idList(question, "options").filter((id) => !wanted.includes(id));
      const options = [...wanted, ...others.slice(0, Math.max(0, (question.min ?? 1) - wanted.length))];
      return [options.includes(KAPI_FORM_OTHER_ID) ? { options, other: "…" } : { options }];
    }
    case "short_text":
    case "long_text":
      return [...first, ...values.map((text) => ({ text })), { text: values.join(" ") }];
    default:
      return first;
  }
};

/** Una respuesta válida que cumple todas las condiciones sobre una pregunta. La decide el evaluador. */
const satisfying = (
  question: KapiFormQuestion,
  conditions: readonly KapiFormCondition[]
): KapiFormValue | undefined => {
  const watched = { ...question, visibleIf: undefined } as KapiFormQuestion;
  const goal: KapiFormQuestion = {
    id: `${question.id}_goal`,
    type: "info",
    title: "",
    visibleIf: { combine: "all", conditions: [...conditions] }
  };
  const small: KapiQuestionnaire = {
    schemaVersion: 1,
    title: "",
    sections: [{ id: "s", title: "", questions: [watched, goal] }]
  };
  return candidates(question, conditions).find((value) =>
    evaluateQuestionnaire(small, { answers: { [question.id]: value } }).visible.some(({ questionIds }) =>
      questionIds.includes(goal.id)
    )
  );
};

/** Con qué respuestas de prueba y en qué paso se abre el recorrido para ver lo que se pidió. */
export const planPreview = (
  questionnaire: KapiQuestionnaire,
  lists: KapiFormLists,
  start: PreviewStart | null,
  mode: KapiFormMode
): PreviewPlan => {
  const open = withoutRequired(questionnaire);
  let answers: KapiFormAnswers = { answers: {} };
  const stepOf = (tried: KapiFormAnswers): number => {
    if (start === null) return 0;
    const at = (sectionId: string, questionIds: readonly string[]): boolean =>
      sectionId === start.sectionId &&
      (start.questionId === undefined || questionIds.includes(start.questionId));
    return listFormSteps(evaluateQuestionnaire(open, tried, lists), mode).findIndex((step) =>
      at(step.sectionId, step.questionIds)
    );
  };

  /** Escribe una respuesta donde va: en las comunes, o en cada elemento de la sección repetida. */
  const write = (questionId: string, value: KapiFormValue): void => {
    const section = findQuestion(open, questionId)?.section;
    if (section?.repeatFor === undefined || section.repeatFor === null) {
      answers = { ...answers, answers: { ...answers.answers, [questionId]: value } };
      return;
    }
    const before = answers.repeated?.[section.id] ?? {};
    const elements = (lists[section.repeatFor.list] ?? []).map(({ id }) => [
      id,
      { answers: { ...before[id]?.answers, [questionId]: value } }
    ]);
    answers = { ...answers, repeated: { ...answers.repeated, [section.id]: Object.fromEntries(elements) } };
  };

  /**
   * Junta lo que hay que cumplir para una regla y para lo que ella mira, por pregunta: así dos
   * condiciones sobre la misma se responden juntas, y cada pregunta se recorre una vez. Con «alguna»
   * alcanza con una de sus condiciones.
   */
  const collect = (
    rule: KapiFormRule | undefined,
    pick: number,
    asked: Map<string, KapiFormCondition[]>
  ): void => {
    const conditions = conditionsOf(rule).filter(isRecord);
    const one = conditions[Math.min(pick, conditions.length - 1)];
    for (const condition of rule?.combine === "any" && one !== undefined ? [one] : conditions) {
      const before = asked.get(condition.question);
      if (before !== undefined) {
        before.push(condition);
        continue;
      }
      asked.set(condition.question, [condition]);
      const found = findQuestion(open, condition.question);
      collect(found?.section.visibleIf, 0, asked);
      collect(found?.question.visibleIf, 0, asked);
    }
  };

  if (start === null) return { answers, step: 0, reached: true };
  const rules = [
    findSection(open, start.sectionId)?.visibleIf,
    start.questionId === undefined ? undefined : findQuestion(open, start.questionId)?.question.visibleIf
  ];
  // En una regla de «alguna», si la primera condición no alcanza se prueba con la siguiente.
  const tries = Math.max(1, ...rules.map((rule) => conditionsOf(rule).length));
  for (let pick = 0; pick < tries; pick++) {
    answers = { answers: {} };
    const asked = new Map<string, KapiFormCondition[]>();
    for (const rule of rules) collect(rule, pick, asked);
    for (const [questionId, conditions] of asked) {
      const question = findQuestion(open, questionId)?.question;
      const value = question && satisfying(question, conditions);
      if (value !== undefined) write(questionId, value);
    }
    const step = stepOf(answers);
    if (step !== -1) return { answers, step, reached: true };
  }
  return { answers: { answers: {} }, step: 0, reached: false };
};
