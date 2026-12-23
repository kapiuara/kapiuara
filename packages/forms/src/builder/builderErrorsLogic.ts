// Los errores que la app le pasa al armador: de quién son, cuáles siguen vigentes, cuál va primero y
// cuántas cosas hay que corregir contando lo que ya encuentra `validateQuestionnaire`.
import type { KapiFormSchemaIssue, KapiQuestionnaire } from "../model";
import { itemsOf } from "./dependentsLogic";
import { findOwner, findQuestion, indexOfId, isRecord, listOf, questionsOf, sectionsOf } from "./draftLogic";
import { sameJson } from "./historyLogic";
import type { KapiBuilderOwner } from "./types";

/**
 * Un error de la app, por ejemplo el de una API que rechazó el cuestionario. Con `questionId` es de
 * esa pregunta; sin él y con `sectionId`, de esa sección; sin ninguno, del cuestionario.
 */
export type KapiQuestionnaireBuilderError = {
  /** El id de la pregunta. */
  questionId?: string | undefined;
  /** El id de la sección. */
  sectionId?: string | undefined;
  /** La propiedad del modelo: `title`, `options`, `min`, `visibleIf`, `repeatFor`… */
  field: string;
  /** En `options` y `rows`: el id de la opción o de la fila. */
  itemId?: string | undefined;
  /** En `visibleIf`: la posición de la condición, desde 0. */
  index?: number | undefined;
  /**
   * La parte del campo que está mal, si tiene varias: `from`, `to`, `fromLabel` o `toLabel` en la
   * `scale` de una matriz; `question`, `operator` o `value` en una condición (con `index`);
   * `notApplicableLabel` en `repeatFor`; `image.src` o `image.alt` en una opción (con `itemId`). Sin
   * ella, o si esa parte no está a la vista, el error se ve en el campo entero.
   */
  part?: string | undefined;
  /** El texto, ya escrito para la persona. */
  message: string;
};

export const NO_ERRORS: readonly KapiQuestionnaireBuilderError[] = [];

/** De quién es un error, o `null` si es del cuestionario. */
export const errorOwner = (error: KapiQuestionnaireBuilderError): KapiBuilderOwner | null => {
  if (error.questionId !== undefined) return { kind: "question", questionId: error.questionId };
  return error.sectionId === undefined ? null : { kind: "section", sectionId: error.sectionId };
};

/** Si un error es de esa pregunta, de esa sección o (con `null`) del cuestionario. */
export const isErrorOf = (error: KapiQuestionnaireBuilderError, owner: KapiBuilderOwner | null): boolean =>
  sameJson(errorOwner(error), owner);

const holderOf = (questionnaire: KapiQuestionnaire, error: KapiQuestionnaireBuilderError): unknown => {
  const owner = errorOwner(error);
  return owner === null ? questionnaire : findOwner(questionnaire, owner);
};

const entryOf = (holder: unknown, error: KapiQuestionnaireBuilderError): unknown => {
  const value = isRecord(holder) ? holder[error.field] : undefined;
  if (error.itemId !== undefined && Array.isArray(value))
    return value.find((item) => isRecord(item) && item["id"] === error.itemId);
  if (error.index !== undefined && isRecord(value))
    return listOf(value["conditions"] as unknown[] | undefined)[error.index];
  return value;
};

/** Las partes que pueden faltar en el modelo: que no estén es su valor, y completarlas las corrige. */
const MAY_BE_MISSING = new Set(["fromLabel", "toLabel", "notApplicableLabel", "image.src", "image.alt"]);

const partOf = (holder: unknown, error: KapiQuestionnaireBuilderError): unknown =>
  (error.part ?? "")
    .split(".")
    .filter((key) => key !== "")
    .reduce<unknown>((value, key) => (isRecord(value) ? value[key] : undefined), entryOf(holder, error));

/**
 * Si un error sigue igual: mira la parte, la opción o la condición que nombra, o la propiedad entera.
 * Una parte que no existe se ve en el campo entero, así que se oculta cuando el campo cambia.
 */
const isUnchanged = (before: unknown, now: unknown, error: KapiQuestionnaireBuilderError): boolean => {
  const old = partOf(before, error);
  if (old === undefined && error.part !== undefined && !MAY_BE_MISSING.has(error.part))
    return sameJson(entryOf(before, error), entryOf(now, error));
  return sameJson(old, partOf(now, error));
};

/**
 * Los errores que siguen vigentes: los de algo que existe y no cambió desde que llegaron. Corregir el
 * campo lo oculta, y deshacer la corrección lo vuelve a mostrar.
 */
export const currentErrors = (
  errors: readonly KapiQuestionnaireBuilderError[],
  arrivedWith: KapiQuestionnaire,
  now: KapiQuestionnaire
): readonly KapiQuestionnaireBuilderError[] => {
  if (errors.length === 0) return NO_ERRORS;
  return errors.filter((error) => {
    if (!isRecord(error)) return false;
    const holder = holderOf(now, error);
    if (holder === undefined) return false;
    const before = holderOf(arrivedWith, error);
    return before === holder || isUnchanged(before, holder, error);
  });
};

/** Si una lista trae algún error que la anterior no tenía. */
export const bringsNewErrors = (
  errors: readonly KapiQuestionnaireBuilderError[],
  before: readonly KapiQuestionnaireBuilderError[]
): boolean => errors.some((error) => !before.some((old) => sameJson(old, error)));

/** Los errores en el orden del cuestionario: los suyos, los de una sección, los de sus preguntas. */
export const errorsInOrder = (
  errors: readonly KapiQuestionnaireBuilderError[],
  questionnaire: KapiQuestionnaire
): readonly KapiQuestionnaireBuilderError[] => {
  const owners: (KapiBuilderOwner | null)[] = [null];
  for (const section of sectionsOf(questionnaire)) {
    if (!isRecord(section)) continue;
    owners.push({ kind: "section", sectionId: section.id });
    for (const question of questionsOf(section))
      if (isRecord(question)) owners.push({ kind: "question", questionId: question.id });
  }
  return owners.flatMap((owner) => errors.filter((error) => isErrorOf(error, owner)));
};

/** El primero en ese orden. */
export const firstError = (
  errors: readonly KapiQuestionnaireBuilderError[],
  questionnaire: KapiQuestionnaire
): KapiQuestionnaireBuilderError | undefined => errorsInOrder(errors, questionnaire)[0];

/** Un problema de `validateQuestionnaire` por el campo donde está: `options[2].label` es `options`, 2. */
export const issueField = (path: string): { field: string; index: number | null } => {
  const field = /^[A-Za-z]*/.exec(path)?.[0] ?? "";
  const index = /\[(\d+)\]/.exec(path)?.[1];
  return { field, index: index === undefined ? null : Number(index) };
};

/** Los errores de una opción o una fila, con la posición que tiene ahora. */
export const withPositions = (
  errors: readonly KapiQuestionnaireBuilderError[],
  questionnaire: KapiQuestionnaire
): readonly KapiQuestionnaireBuilderError[] =>
  errors.map((error) => {
    const { field, itemId, questionId } = error;
    if (itemId === undefined || questionId === undefined || (field !== "options" && field !== "rows"))
      return error;
    const question = findQuestion(questionnaire, questionId)?.question;
    return question === undefined ? error : { ...error, index: indexOfId(itemsOf(question, field), itemId) };
  });

/**
 * Cuántas cosas hay que corregir. Un campo con error de la app no se cuenta otra vez por lo que ya le
 * falta; si el error es de una opción o una condición, sólo tapa lo de ésa.
 */
export const countToFix = (
  issues: readonly KapiFormSchemaIssue[],
  errors: readonly KapiQuestionnaireBuilderError[]
): number => {
  const reported = (issue: KapiFormSchemaIssue): boolean => {
    const at = issueField(issue.path);
    return errors.some(
      ({ field, index }) => field === at.field && (index === undefined || index === at.index)
    );
  };
  return errors.length + issues.filter((issue) => !reported(issue)).length;
};
