// El largo máximo de cada clase de texto. No se corta lo que se escribe ni lo que se pega: cortar
// pierde texto sin avisar. Lo que se pasa es un error más, en su campo, hasta que se acorta.
import type { KapiQuestionnaire } from "../model";
import { errorOwner } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { conditionValueKind } from "./conditionLogic";
import { itemsOf } from "./dependentsLogic";
import { conditionsOf, findQuestion, isRecord, questionsOf, sectionsOf } from "./draftLogic";
import { sameJson } from "./historyLogic";
import { fieldMeaning } from "./fieldsLogic";
import type { KapiBuilderOwner } from "./types";

/** Las clases de texto que pueden tener un largo máximo. */
export type KapiBuilderTextKind =
  | "questionnaire.title"
  | "questionnaire.description"
  | "section.title"
  | "section.description"
  /** El texto para saltear un elemento de una sección que se repite. */
  | "section.notApplicableLabel"
  | "question.title"
  | "question.help"
  /** Lo que se acepta en un consentimiento. */
  | "question.statement"
  /** El texto de «Otro». */
  | "question.otherLabel"
  /** Los textos de los extremos de una escala, también la de una matriz. */
  | "question.scaleLabel"
  /** Las opciones, y las columnas de una matriz. */
  | "option.label"
  | "option.imageSrc"
  | "option.imageAlt"
  /** Las filas de una matriz. */
  | "row.label"
  /** El valor escrito de una condición. */
  | "condition.value";

/** El largo máximo de cada clase de texto, en caracteres. La que falta no tiene. */
export type KapiBuilderMaxLengths = { [K in KapiBuilderTextKind]?: number | undefined };

/** El largo como lo cuenta el evaluador: en puntos de código, no en unidades UTF-16. */
export const textLength = (text: string): number => Array.from(text).length;

/** Un texto que se pasó. `locale` es el del texto largo, si tiene varios. */
type Told = (length: number, max: number, locale: string | undefined) => string;

type Place = Omit<KapiQuestionnaireBuilderError, "message">;

/** Dónde está cada texto de una pregunta o sección y de qué clase es. */
const textsOf = (questionnaire: KapiQuestionnaire): [KapiBuilderTextKind, Place, unknown][] => {
  const found: [KapiBuilderTextKind, Place, unknown][] = [
    ["questionnaire.title", { field: "title" }, questionnaire.title],
    ["questionnaire.description", { field: "description" }, questionnaire.description]
  ];
  const conditions = (owner: Place, rule: unknown) =>
    conditionsOf(rule as never).forEach((condition: unknown, index) => {
      if (!isRecord(condition)) return;
      const looked = findQuestion(questionnaire, condition["question"] as string)?.question;
      // El valor puede ser un id, un número o una fecha: sólo cuenta el que se escribe.
      if (looked !== undefined && conditionValueKind(looked.type, condition["operator"] as never) === "text")
        found.push(["condition.value", { ...owner, index, part: "value" }, condition["value"]]);
    });
  for (const section of sectionsOf(questionnaire)) {
    if (!isRecord(section)) continue;
    const at = { sectionId: section.id, field: "" };
    found.push(["section.title", { ...at, field: "title" }, section.title]);
    found.push(["section.description", { ...at, field: "description" }, section.description]);
    if (isRecord(section.repeatFor) && section.repeatFor.allowNotApplicable === true)
      found.push([
        "section.notApplicableLabel",
        { ...at, field: "repeatFor", part: "notApplicableLabel" },
        section.repeatFor.notApplicableLabel
      ]);
    conditions({ ...at, field: "visibleIf" }, section.visibleIf);
    for (const question of questionsOf(section)) {
      if (!isRecord(question)) continue;
      const own = question as unknown as Record<string, unknown>;
      const here = { questionId: question.id, field: "" };
      const add = (kind: KapiBuilderTextKind, field: string) =>
        found.push([kind, { ...here, field }, own[field]]);
      add("question.title", "title");
      add("question.help", "help");
      if (question.type === "consent") add("question.statement", "statement");
      if (own["other"] === true) add("question.otherLabel", "otherLabel");
      if (question.type === "scale")
        for (const end of ["fromLabel", "toLabel"]) add("question.scaleLabel", end);
      const { scale } = own;
      if (question.type === "matrix" && isRecord(scale))
        for (const part of ["fromLabel", "toLabel"])
          found.push(["question.scaleLabel", { ...here, field: "scale", part }, scale[part]]);
      for (const list of ["options", "rows"] as const) {
        if (fieldMeaning(question.type, list) === undefined) continue;
        for (const item of itemsOf(question, list)) {
          if (!isRecord(item)) continue;
          const place = { ...here, field: list, itemId: item["id"] as string };
          found.push([list === "rows" ? "row.label" : "option.label", place, item["label"]]);
          const { image } = item;
          if (!isRecord(image)) continue;
          found.push(["option.imageSrc", { ...place, part: "image.src" }, image["src"]]);
          found.push(["option.imageAlt", { ...place, part: "image.alt" }, image["alt"]]);
        }
      }
      conditions({ ...here, field: "visibleIf" }, question.visibleIf);
    }
  }
  return found;
};

/** Los textos que se pasan, como errores en su lugar. Con varios idiomas, el primero que se pasa. */
export const longTextErrors = (
  questionnaire: KapiQuestionnaire,
  limits: KapiBuilderMaxLengths | undefined,
  told: Told
): KapiQuestionnaireBuilderError[] => {
  if (limits === undefined) return [];
  return textsOf(questionnaire).flatMap(([kind, place, text]) => {
    const max = limits[kind];
    if (max === undefined) return [];
    const written =
      typeof text === "string" ? [[undefined, text] as const] : isRecord(text) ? Object.entries(text) : [];
    for (const [locale, value] of written as (readonly [string | undefined, unknown])[]) {
      const length = typeof value === "string" ? textLength(value) : 0;
      if (length > max) return [{ ...place, message: told(length, max, locale) }];
    }
    return [];
  });
};

/** Si dos errores son del mismo lugar. */
export const samePlace = (a: KapiQuestionnaireBuilderError, b: KapiQuestionnaireBuilderError): boolean =>
  a.field === b.field &&
  a.itemId === b.itemId &&
  a.index === b.index &&
  a.part === b.part &&
  sameJson(errorOwner(a), errorOwner(b) as KapiBuilderOwner | null);

/** Los errores de la app y los de largo. En el mismo lugar va el de la app. */
export const withLongTexts = (
  errors: readonly KapiQuestionnaireBuilderError[],
  long: readonly KapiQuestionnaireBuilderError[]
): readonly KapiQuestionnaireBuilderError[] =>
  long.length === 0
    ? errors
    : [...errors, ...long.filter((error) => !errors.some((own) => samePlace(own, error)))];

/** Desde qué parte del máximo se muestra cuánto va escrito. */
const NEAR = 0.8;

/** Cuánto va escrito y cuánto entra, cerca del máximo. Lejos o pasado, `null`: ahí habla el error. */
export const nearLimit = (value: string, max: number | undefined): { length: number; max: number } | null => {
  if (max === undefined) return null;
  const length = textLength(value);
  return length > 0 && length >= max * NEAR && length <= max ? { length, max } : null;
};
