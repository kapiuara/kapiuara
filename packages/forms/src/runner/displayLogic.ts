// Lo que se lee: el texto de un error y una respuesta escrita para la revisión.
import { readOwn } from "../own";
import { KAPI_FORM_OTHER_ID } from "../model";
import type { KapiFormError, KapiFormOption, KapiFormQuestion, KapiFormValue } from "../model";
import type { KapiQuestionnaireErrorText, KapiQuestionnaireLabels, KapiQuestionnaireLimit } from "./labels";
import { isoToDate } from "./valueLogic";

/** Una fecha `AAAA-MM-DD` como se lee en un idioma (`3 de marzo de 2026`). Lo que no es una fecha queda como vino. */
export const formatFormDate = (iso: string, locale: string): string => {
  const date = isoToDate(iso);
  if (date === null) return iso;
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(date);
  } catch {
    return iso;
  }
};

/** Un número como se lee en un idioma, con todos sus decimales. */
export const formatFormNumber = (n: number, locale: string): string => {
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(n);
  } catch {
    return String(n);
  }
};

const asNumber = (value: string | number | undefined): number | undefined =>
  typeof value === "number" ? value : undefined;

/** Los textos de los errores, entre todos los del recorrido. */
type FormErrorLabels = Pick<
  KapiQuestionnaireLabels,
  | "errorRequired"
  | "errorFormat"
  | "errorTooLong"
  | "errorRange"
  | "errorOption"
  | "errorOther"
  | "errorCount"
  | "errorIncomplete"
  | "errorSum"
  | "errorSize"
>;

/**
 * El texto de un error, con sus números. Los límites de una fecha se escriben como fecha. Cada
 * texto recibe la pregunta como último argumento, para decir algo distinto según su tipo.
 */
export const formErrorMessage = (
  labels: FormErrorLabels,
  error: Pick<KapiFormError, "code" | "params">,
  locale: string,
  question: KapiFormQuestion
): string => {
  const params = error.params ?? {};
  const limit = (value: string | number | undefined): KapiQuestionnaireLimit =>
    typeof value === "string"
      ? formatFormDate(value, locale)
      : value === undefined
        ? undefined
        : formatFormNumber(value, locale);
  const fixed = (text: KapiQuestionnaireErrorText): string =>
    typeof text === "function" ? text(question) : text;
  switch (error.code) {
    case "required":
      return fixed(labels.errorRequired);
    case "format":
      return fixed(labels.errorFormat);
    case "too_long":
      return labels.errorTooLong(asNumber(params.max) ?? 0, question);
    case "range":
      return labels.errorRange(limit(params.min), limit(params.max), question);
    case "option":
      return fixed(labels.errorOption);
    case "other":
      return fixed(labels.errorOther);
    case "count":
      return labels.errorCount(asNumber(params.min), asNumber(params.max), question);
    case "incomplete":
      return fixed(labels.errorIncomplete);
    case "sum":
      return labels.errorSum(asNumber(params.total) ?? 0, question);
    case "size":
      return labels.errorSize(asNumber(params.maxSizeMb) ?? 0, question);
    default:
      return fixed(labels.errorFormat);
  }
};

/** Lo que hace falta para escribir una respuesta: los textos ya resueltos y el idioma. */
export type FormAnswerDisplay = {
  /** Resuelve el texto de una opción o de una fila. */
  text: (option: KapiFormOption) => string;
  /** El idioma de los números y las fechas. */
  locale: string;
  /** Los textos del recorrido (`yes`, `no`, `accepted`). */
  labels: Pick<KapiQuestionnaireLabels, "yes" | "no" | "accepted">;
};

/**
 * Una respuesta escrita para leer, un renglón por dato: un texto, la opción elegida, una fila de
 * una matriz con lo que se marcó, cada lugar de un orden. Sin respuesta, `[]`.
 */
export const formatFormAnswer = (
  question: KapiFormQuestion,
  value: KapiFormValue | undefined,
  { text, locale, labels }: FormAnswerDisplay
): string[] => {
  if (value === undefined) return [];
  const options: readonly KapiFormOption[] =
    "options" in question && Array.isArray(question.options) ? question.options : [];
  const optionLabel = (id: string): string => {
    if (id === KAPI_FORM_OTHER_ID && value.other !== undefined) return value.other;
    const option = options.find((o) => o.id === id);
    return option === undefined ? id : text(option);
  };
  switch (question.type) {
    case "short_text":
    case "long_text":
      return value.text === undefined ? [] : [value.text];
    case "number":
    case "scale":
      return value.number === undefined ? [] : [formatFormNumber(value.number, locale)];
    case "date":
      return value.date === undefined ? [] : [formatFormDate(value.date, locale)];
    case "yes_no":
      return value.yesNo === undefined ? [] : [value.yesNo ? labels.yes : labels.no];
    case "single_choice":
      return value.option === undefined ? [] : [optionLabel(value.option)];
    case "multiple_choice":
      return (value.options ?? []).map(optionLabel);
    case "ranking":
      return (value.order ?? []).map((id, index) => `${index + 1}. ${optionLabel(id)}`);
    case "constant_sum":
      return options.flatMap((option) => {
        const amount = readOwn(value.amounts, option.id);
        return amount === undefined ? [] : [`${text(option)}: ${formatFormNumber(amount, locale)}`];
      });
    case "matrix":
      return (question.rows ?? []).flatMap((row) => {
        const cell = readOwn(value.rows, row.id);
        if (cell === undefined) return [];
        const chosen =
          cell.number !== undefined
            ? formatFormNumber(cell.number, locale)
            : cell.option !== undefined
              ? optionLabel(cell.option)
              : (cell.options ?? []).map(optionLabel).join(", ");
        return chosen === "" ? [] : [`${text(row)}: ${chosen}`];
      });
    case "file":
      return (value.files ?? []).map((file) => file.name);
    case "consent":
      return value.accepted === true ? [labels.accepted] : [];
    default:
      return [];
  }
};
