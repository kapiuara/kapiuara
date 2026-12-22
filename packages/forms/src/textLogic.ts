// Los textos de un cuestionario: elegir el idioma y completar las plantillas `{{id}}`.
import { readOwn } from "./own";
import { KAPI_FORM_OTHER_ID } from "./model";
import type {
  KapiFormAnswers,
  KapiFormListElement,
  KapiFormOption,
  KapiFormQuestion,
  KapiFormText,
  KapiFormValue,
  KapiQuestionnaire
} from "./model";

/** La parte de idioma de un locale: `es` para `es-AR`. */
const languageOf = (locale: string): string => locale.split(/[-_]/)[0] ?? locale;

/**
 * Elige el texto para un idioma. Un texto simple se devuelve tal cual. De un mapa se prueba, en
 * orden: el locale exacto (`es-AR`), su idioma (`es`), el locale de respaldo, su idioma, y por
 * último el primer texto que haya. Sin texto, devuelve `""`.
 */
export const resolveText = (
  text: KapiFormText | undefined | null,
  locale: string,
  fallbackLocale?: string
): string => {
  if (text === undefined || text === null) return "";
  if (typeof text === "string") return text;
  const wanted = [locale, languageOf(locale)];
  if (fallbackLocale !== undefined) wanted.push(fallbackLocale, languageOf(fallbackLocale));
  for (const key of wanted) {
    const found = readOwn(text, key);
    if (typeof found === "string") return found;
  }
  return Object.values(text).find((value) => typeof value === "string") ?? "";
};

/** Una plantilla: `{{id}}`, con espacios opcionales adentro. */
const TOKEN = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

/** El nombre que resuelve al elemento actual de una sección repetida. */
export const KAPI_FORM_ELEMENT_TOKEN = "element.label";

/** Los nombres que usa un texto en sus plantillas, en orden y sin repetir. */
export const listPipeTokens = (text: string): string[] => {
  const names: string[] = [];
  for (const match of text.matchAll(TOKEN)) {
    const name = match[1];
    if (name !== undefined && !names.includes(name)) names.push(name);
  }
  return names;
};

/** Qué necesita `pipeText` además del texto y las respuestas. */
export type KapiFormPipeOptions = {
  /**
   * El idioma en que se muestran los textos de las opciones.
   * @default "es"
   */
  locale?: string | undefined;
  /** El idioma de respaldo cuando una opción no tiene texto en `locale`. */
  fallbackLocale?: string | undefined;
  /**
   * Cómo se escribe un «sí».
   * @default "Sí"
   */
  yesLabel?: string | undefined;
  /**
   * Cómo se escribe un «no».
   * @default "No"
   */
  noLabel?: string | undefined;
  /** La sección repetida en la que está el texto. Va junto con `element`. */
  sectionId?: string | undefined;
  /** El elemento actual de esa sección: sus respuestas se leen primero, y resuelve `{{element.label}}`. */
  element?: KapiFormListElement | undefined;
};

const optionsOf = (question: KapiFormQuestion): readonly KapiFormOption[] =>
  "options" in question && Array.isArray(question.options) ? question.options : [];

/** Una respuesta tal como se lee en una oración. Lo que no tiene una forma corta (matriz, reparto, consentimiento) da `""`. */
const displayValue = (
  question: KapiFormQuestion,
  value: KapiFormValue,
  options: KapiFormPipeOptions
): string => {
  const locale = options.locale ?? "es";
  const labelOf = (id: string): string => {
    if (id === KAPI_FORM_OTHER_ID && value.other !== undefined) return value.other;
    const option = optionsOf(question).find((o) => o.id === id);
    return option === undefined ? "" : resolveText(option.label, locale, options.fallbackLocale);
  };
  const joined = (ids: readonly string[]): string =>
    ids
      .map(labelOf)
      .filter((label) => label !== "")
      .join(", ");
  if (value.text !== undefined) return value.text;
  if (value.number !== undefined) return String(value.number);
  if (value.date !== undefined) return value.date;
  if (value.yesNo !== undefined) return value.yesNo ? (options.yesLabel ?? "Sí") : (options.noLabel ?? "No");
  if (value.option !== undefined) return labelOf(value.option);
  if (value.options !== undefined) return joined(value.options);
  if (value.order !== undefined) return joined(value.order);
  if (value.files !== undefined) return value.files.map((file) => file.name).join(", ");
  return "";
};

/**
 * Completa las plantillas de un texto con respuestas anteriores. `{{id}}` se reemplaza por la
 * respuesta a esa pregunta tal como se lee (el texto de la opción, el número, la fecha como vino),
 * o por `""` si no hay; `{{element.label}}` por el elemento actual de una sección repetida.
 * Dentro de una sección repetida se lee primero la respuesta del mismo elemento.
 *
 * Lo que no nombra una pregunta del cuestionario queda escrito como estaba. No hay expresiones ni
 * HTML: el resultado es texto plano. Conviene pasar las respuestas ya limpias (`cleaned`), así
 * una respuesta oculta o inválida no aparece en un texto.
 */
export const pipeText = (
  text: string,
  answers: KapiFormAnswers,
  questionnaire: KapiQuestionnaire,
  options: KapiFormPipeOptions = {}
): string => {
  if (!text.includes("{{")) return text;
  const questions = new Map<string, KapiFormQuestion>();
  for (const section of questionnaire.sections ?? []) {
    for (const question of section.questions ?? []) questions.set(question.id, question);
  }
  const { sectionId, element } = options;
  const own =
    sectionId !== undefined && element !== undefined
      ? readOwn(readOwn(answers.repeated, sectionId), element.id)?.answers
      : undefined;
  return text.replace(TOKEN, (written: string, name: string) => {
    if (name === KAPI_FORM_ELEMENT_TOKEN) return element === undefined ? written : element.label;
    const question = questions.get(name);
    if (question === undefined) return written;
    const value = readOwn(own, name) ?? readOwn(answers.answers, name);
    return value === undefined ? "" : displayValue(question, value, options);
  });
};
