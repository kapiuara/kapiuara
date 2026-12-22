// Los errores que llegan de afuera (una API que rechazó el envío): dónde va cada uno, cuáles ya
// respondió de nuevo la persona y cuándo una lista cuenta como una respuesta nueva del servidor.
import type { KapiFormStep } from "../model";
import { sameFormItem } from "./stepLogic";

/** Un error que no sale del evaluador: lo trae la app, con su texto ya escrito. */
export type KapiQuestionnaireError = {
  /** El id de la sección. */
  sectionId: string;
  /** El id del elemento, dentro de una sección repetida. Sin valor o `null`, la sección no se repite. */
  elementId?: string | null | undefined;
  /** El id de la pregunta. */
  questionId: string;
  /** El texto que ve la persona, en su campo y en el resumen. */
  message: string;
};

const SEPARATOR = "\u0000";

/**
 * La lista sin lo que no es un error: una entrada `null`, un número, o un objeto sin sus ids o su
 * texto. Llega de una API, así que puede traer cualquier cosa. Si no sobra nada, es la misma lista.
 */
export const placeableExternalErrors = (errors: readonly unknown[]): readonly KapiQuestionnaireError[] => {
  const isError = (entry: unknown): entry is KapiQuestionnaireError => {
    if (typeof entry !== "object" || entry === null) return false;
    const { sectionId, questionId, message } = entry as Record<string, unknown>;
    return typeof sectionId === "string" && typeof questionId === "string" && typeof message === "string";
  };
  return errors.every(isError) ? errors : errors.filter(isError);
};

/** La clave del lugar de un error: sección, elemento y pregunta. */
export const externalErrorPlace = (
  error: Pick<KapiQuestionnaireError, "sectionId" | "elementId" | "questionId">
): string => [error.sectionId, error.elementId ?? "", error.questionId].join(SEPARATOR);

/** El paso donde se ve la pregunta de un error, o -1 si está oculta o no existe. */
export const externalErrorStep = (steps: readonly KapiFormStep[], error: KapiQuestionnaireError): number =>
  steps.findIndex(
    (step) =>
      sameFormItem(step, { sectionId: error.sectionId, elementId: error.elementId ?? null }) &&
      step.questionIds.includes(error.questionId)
  );

/** El paso del primer error de la lista que se puede ubicar, o -1. */
export const firstExternalErrorStep = (
  steps: readonly KapiFormStep[],
  errors: readonly KapiQuestionnaireError[]
): number => {
  for (const error of errors) {
    const index = externalErrorStep(steps, error);
    if (index !== -1) return index;
  }
  return -1;
};

/**
 * Si `next` sólo trae errores que ya estaban en `previous`: es la misma lista, o la misma con
 * alguno menos (la app sacó el que la persona ya corrigió). No es una respuesta nueva del servidor.
 */
export const isSameOrFewerErrors = (
  next: readonly KapiQuestionnaireError[],
  previous: readonly KapiQuestionnaireError[]
): boolean => {
  const known = new Set(previous.map((error) => externalErrorPlace(error) + SEPARATOR + error.message));
  return next.every((error) => known.has(externalErrorPlace(error) + SEPARATOR + error.message));
};

/** Los textos de los errores de una pregunta que siguen a la vista, juntos. */
export const externalErrorMessage = (
  errors: readonly KapiQuestionnaireError[],
  dismissed: ReadonlySet<string>,
  place: Pick<KapiQuestionnaireError, "sectionId" | "elementId" | "questionId">
): string | undefined => {
  const key = externalErrorPlace(place);
  if (dismissed.has(key)) return undefined;
  const messages = errors.filter((error) => externalErrorPlace(error) === key).map((error) => error.message);
  return messages.length === 0 ? undefined : messages.join(" ");
};
