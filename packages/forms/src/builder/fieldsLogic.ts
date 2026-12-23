// Interno: qué campos tiene cada tipo de pregunta y qué significan. El modelo lo dice en tipos, que
// no existen al ejecutar; esta tabla es su forma en runtime y TypeScript exige que esté completa.
import type { KapiFormQuestion, KapiFormQuestionBase, KapiFormQuestionType } from "../model";
import { readOwn } from "../own";

type OwnKey<T extends KapiFormQuestionType> = Exclude<
  keyof Extract<KapiFormQuestion, { type: T }>,
  keyof KapiFormQuestionBase | "type"
>;

/**
 * El significado de cada campo propio. Dos tipos comparten un campo sólo si significa lo mismo: el
 * `min` de un número es un valor y el de una opción múltiple, una cantidad.
 */
const FIELDS: { [T in KapiFormQuestionType]: Record<OwnKey<T>, string> } = {
  short_text: {},
  long_text: {},
  number: { min: "value", max: "value" },
  date: { min: "date", max: "date" },
  yes_no: {},
  single_choice: {
    options: "options",
    other: "other",
    otherLabel: "other",
    presentation: "presentation",
    shuffleOptions: "shuffle"
  },
  multiple_choice: {
    options: "options",
    other: "other",
    otherLabel: "other",
    min: "count",
    max: "count",
    shuffleOptions: "shuffle"
  },
  scale: { from: "scale", to: "scale", fromLabel: "scale", toLabel: "scale", preset: "scale" },
  matrix: { rows: "rows", options: "options", scale: "columns", multiple: "columns" },
  ranking: { options: "options", max: "count" },
  constant_sum: { options: "options", total: "total" },
  file: { maxFiles: "files", accept: "files", maxSizeMb: "files" },
  consent: { statement: "statement" },
  info: {}
};

const EVERY_FIELD = new Set(Object.values(FIELDS).flatMap((fields) => Object.keys(fields)));

export const isQuestionType = (type: unknown): type is KapiFormQuestionType =>
  typeof type === "string" && readOwn(FIELDS, type) !== undefined;

/** Qué significa un campo propio en ese tipo, o `undefined` si el tipo no lo tiene. */
export const fieldMeaning = (type: string, key: string): string | undefined =>
  readOwn(readOwn<Record<string, string>>(FIELDS, type), key);

/** Si una propiedad puede ir en una pregunta de ese tipo. Lo que el modelo no conoce, puede. */
export const acceptsField = (type: string, key: string): boolean => {
  if (key === "id" || key === "type") return false;
  if (!isQuestionType(type)) return true;
  if (key === "required") return type !== "info";
  return !EVERY_FIELD.has(key) || fieldMeaning(type, key) !== undefined;
};

/** Los campos sin los que el tipo no tiene forma, para completar los que falten. */
export const requiredFields = (type: KapiFormQuestionType): Record<string, unknown> => {
  switch (type) {
    case "single_choice":
    case "multiple_choice":
    case "ranking":
      return { options: [] };
    case "constant_sum":
      return { options: [], total: 100 };
    case "scale":
      return { from: 1, to: 5 };
    case "matrix":
      return { rows: [], options: [] };
    case "consent":
      return { statement: "" };
    default:
      return {};
  }
};
