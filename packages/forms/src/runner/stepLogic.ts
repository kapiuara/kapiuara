// Los pasos tal como los ve una persona: su clave, el orden cuando una sección mezcla sus
// preguntas, a dónde ir si el paso actual deja de existir, y qué errores son de cada paso.
import { shuffleItems } from "../shuffleLogic";
import type { KapiFormError, KapiFormMode, KapiFormStep, KapiQuestionnaire } from "../model";

const SEPARATOR = "\u0000";

/** La clave estable de un paso: sección, elemento y, en modo `question`, la pregunta. */
export const formStepKey = (step: KapiFormStep, mode: KapiFormMode): string =>
  [step.sectionId, step.elementId ?? "", mode === "question" ? (step.questionIds[0] ?? "") : ""].join(
    SEPARATOR
  );

/** Si dos pasos son de la misma sección y el mismo elemento. */
export const sameFormItem = (
  a: Pick<KapiFormStep, "sectionId" | "elementId">,
  b: Pick<KapiFormStep, "sectionId" | "elementId">
): boolean => a.sectionId === b.sectionId && a.elementId === b.elementId;

/**
 * Los pasos con las preguntas de las secciones `shuffleQuestions` en el orden que le toca a esta
 * persona. Sin semilla no se mezcla nada: el orden es el del cuestionario. La semilla de cada
 * sección es `semilla:idDeSección`, la misma para todos sus elementos. Los bloques informativos no
 * se mueven: sólo las preguntas se reparten entre los lugares que quedan.
 */
export const orderFormSteps = (
  steps: readonly KapiFormStep[],
  questionnaire: KapiQuestionnaire,
  seed: string | undefined,
  mode: KapiFormMode
): KapiFormStep[] => {
  if (seed === undefined) return [...steps];
  const shuffled = new Map<string, string[]>();
  for (const section of questionnaire.sections ?? []) {
    if (section.shuffleQuestions !== true) continue;
    const order = shuffleItems(
      // Un bloque informativo conserva su lugar: suele presentar lo que sigue o cerrar lo anterior.
      section.questions.map((question) => ({ id: question.id, fixed: question.type === "info" })),
      `${seed}:${section.id}`
    );
    shuffled.set(
      section.id,
      order.map((item) => item.id)
    );
  }
  if (shuffled.size === 0) return [...steps];
  const rank = (step: KapiFormStep, questionId: string): number =>
    shuffled.get(step.sectionId)?.indexOf(questionId) ?? 0;
  if (mode === "section") {
    return steps.map((step) =>
      shuffled.has(step.sectionId)
        ? { ...step, questionIds: [...step.questionIds].sort((a, b) => rank(step, a) - rank(step, b)) }
        : step
    );
  }
  // En modo `question` los pasos de una misma sección (y elemento) vienen seguidos: se reordena cada tramo.
  const result: KapiFormStep[] = [];
  let start = 0;
  while (start < steps.length) {
    const first = steps[start] as KapiFormStep;
    let end = start + 1;
    while (end < steps.length && sameFormItem(steps[end] as KapiFormStep, first)) end++;
    const run = steps.slice(start, end);
    if (shuffled.has(first.sectionId)) {
      run.sort((a, b) => rank(a, a.questionIds[0] ?? "") - rank(b, b.questionIds[0] ?? ""));
    }
    result.push(...run);
    start = end;
  }
  return result;
};

/**
 * El número que se muestra junto a cada pregunta. Es el del evaluador, salvo en un paso con las
 * preguntas mezcladas: ahí los mismos números se reparten en el orden en que se ven, para que no
 * salgan salteados.
 */
export const displayNumbers = (
  questionIds: readonly string[],
  numberOf: (questionId: string) => number | undefined
): Map<string, number> => {
  const numbered = questionIds.filter((id) => numberOf(id) !== undefined);
  const sorted = numbered.map((id) => numberOf(id) as number).sort((a, b) => a - b);
  return new Map(numbered.map((id, index) => [id, sorted[index] as number]));
};

/**
 * La posición del paso actual. Si su clave ya no está (una respuesta cambió y el paso desapareció),
 * va al primer paso de la misma sección y elemento; si tampoco queda ninguno, al paso anterior más
 * cercano que siga existiendo, mirando el orden que tenían los pasos antes del cambio.
 */
export const locateFormStep = (
  steps: readonly KapiFormStep[],
  mode: KapiFormMode,
  current: { key: string; sectionId: string; elementId: string | null } | null,
  previousKeys: readonly string[]
): number => {
  if (steps.length === 0 || current === null) return 0;
  const keys = steps.map((step) => formStepKey(step, mode));
  const exact = keys.indexOf(current.key);
  if (exact !== -1) return exact;
  const sameItem = steps.findIndex((step) => sameFormItem(step, current));
  if (sameItem !== -1) return sameItem;
  for (let i = previousKeys.indexOf(current.key) - 1; i >= 0; i--) {
    const found = keys.indexOf(previousKeys[i] as string);
    if (found !== -1) return found;
  }
  return 0;
};

/** Los errores de un paso, en el orden en que se ven sus preguntas. */
export const formStepErrors = (errors: readonly KapiFormError[], step: KapiFormStep): KapiFormError[] =>
  step.questionIds.flatMap((questionId) =>
    errors.filter((error) => sameFormItem(error, step) && error.questionId === questionId)
  );

/** El primer paso con algún error, o -1. */
export const firstStepWithErrors = (
  steps: readonly KapiFormStep[],
  errors: readonly KapiFormError[]
): number => steps.findIndex((step) => formStepErrors(errors, step).length > 0);

/** El avance del recorrido como porcentaje: los pasos que quedaron atrás sobre el total. */
export const stepPercent = (index: number, total: number): number =>
  total <= 0 ? 0 : Math.round((Math.min(Math.max(index, 0), total) / total) * 100);
