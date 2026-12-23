// Qué propiedades ofrece el armador. Ocultar una no la quita de un cuestionario que ya la trae.
import { KAPI_FORM_SCALE_PRESETS } from "../model";
import { isRecord } from "./draftLogic";
import type { KapiFormQuestion, KapiFormQuestionBase, KapiFormQuestionType, KapiFormSection } from "../model";

/**
 * Una propiedad que la app puede ocultar: de toda pregunta (`question.help`), de un tipo
 * (`date.min`, `matrix.multiple`), de las opciones y filas (`option.fixed`), de una sección
 * (`section.repeatFor`) o del cuestionario.
 */
export type KapiBuilderProperty =
  | {
      [T in KapiFormQuestionType]: `${T}.${Exclude<
        keyof Extract<KapiFormQuestion, { type: T }>,
        keyof KapiFormQuestionBase | "type"
      > &
        string}`;
    }[KapiFormQuestionType]
  | "question.help"
  | "question.required"
  | "question.visibleIf"
  | "option.image"
  | "option.fixed"
  | `section.${Exclude<keyof KapiFormSection, "id" | "title" | "questions">}`
  | "questionnaire.title"
  | "questionnaire.description";

/** Si se ofrece una propiedad. */
export type OffersProperty = (property: KapiBuilderProperty) => boolean;

export const offersFrom = (hidden: readonly KapiBuilderProperty[] | undefined): OffersProperty => {
  const names = new Set<string>(hidden);
  return (property) => !names.has(property);
};

const ITEM_FIELDS = new Set(["options", "rows"]);

/** Las propiedades de una pregunta que tienen un campo en pantalla. */
export const drawnQuestionFields = (question: KapiFormQuestion, offers: OffersProperty): Set<string> => {
  const fields = new Set<string>(["title", "type"]);
  for (const base of ["help", "visibleIf"] as const) if (offers(`question.${base}`)) fields.add(base);
  if (question.type !== "info" && offers("question.required")) fields.add("required");
  const scaled = question.type === "matrix" && isRecord(question.scale);
  // Con un rango fijo, los extremos los pone la escala elegida y no tienen campo.
  const ranged = question.type === "scale" && (question.preset ?? "") in KAPI_FORM_SCALE_PRESETS;
  const own: Partial<Record<KapiFormQuestionType, readonly string[]>> = {
    number: ["min", "max"],
    date: ["min", "max"],
    single_choice: ["options", "other", "otherLabel", "presentation", "shuffleOptions"],
    multiple_choice: ["options", "other", "otherLabel", "min", "max", "shuffleOptions"],
    scale: ["preset", ...(ranged ? [] : ["from", "to"]), "fromLabel", "toLabel"],
    matrix: scaled ? ["rows", "scale"] : ["rows", "options", "multiple"],
    ranking: ["options", "max"],
    constant_sum: ["options", "total"],
    file: ["maxFiles", "maxSizeMb", "accept"],
    consent: ["statement"]
  };
  for (const name of own[question.type] ?? []) {
    if (name === "otherLabel" && !("other" in question && question.other === true)) continue;
    // Sin opciones no hay pregunta: ésas no se ocultan.
    if (ITEM_FIELDS.has(name) || offers(`${question.type}.${name}` as KapiBuilderProperty)) fields.add(name);
  }
  return fields;
};

/** Las propiedades de una sección que tienen un campo en pantalla. */
export const drawnSectionFields = (
  section: KapiFormSection,
  offers: OffersProperty,
  hasLists: boolean
): Set<string> => {
  const fields = new Set<string>(["title"]);
  for (const name of ["description", "shuffleQuestions", "visibleIf"] as const)
    if (offers(`section.${name}`)) fields.add(name);
  if (offers("section.repeatFor") && (hasLists || section.repeatFor !== undefined)) fields.add("repeatFor");
  return fields;
};
