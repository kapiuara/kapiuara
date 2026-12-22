// La estructura de un cuestionario: qué versión es y si cumple las reglas para publicarse.
//
// Es otra cosa que el evaluador. El evaluador supone un cuestionario bien armado y decide sobre
// respuestas; esto revisa el cuestionario en sí, antes de que nadie lo responda.
import { isFormDate } from "./answerLogic";
import { parseFormNumber } from "./evaluateLogic";
import {
  KAPI_FORM_MAX_QUESTIONS,
  KAPI_FORM_OPERATORS_BY_TYPE,
  KAPI_FORM_OTHER_ID,
  KAPI_FORM_SCALE_PRESETS,
  KAPI_FORM_SCHEMA_VERSION
} from "./model";
import type {
  KapiFormOption,
  KapiFormQuestion,
  KapiFormRule,
  KapiFormScale,
  KapiFormScalePreset,
  KapiFormSchemaIssue,
  KapiFormSchemaIssueCode,
  KapiFormText,
  KapiQuestionnaire
} from "./model";
import { KAPI_FORM_ELEMENT_TOKEN, listPipeTokens } from "./textLogic";

/** Por qué `migrateQuestionnaire` no pudo leer un cuestionario. */
export type KapiFormSchemaErrorCode = "not_a_questionnaire" | "unsupported_version";

/**
 * El error de `migrateQuestionnaire`. `unsupported_version` con una versión mayor a la soportada
 * quiere decir que el cuestionario lo escribió una versión más nueva de este paquete.
 */
export class KapiFormSchemaError extends Error {
  /** Qué pasó. */
  readonly code: KapiFormSchemaErrorCode;
  /** El `schemaVersion` que traía, tal como vino. */
  readonly found: unknown;
  /** La versión más alta que este paquete entiende. */
  readonly supported: number;

  constructor(code: KapiFormSchemaErrorCode, found: unknown) {
    super(
      code === "not_a_questionnaire"
        ? "El valor no es un cuestionario: falta el objeto o su schemaVersion."
        : `El cuestionario usa schemaVersion ${String(found)} y este paquete entiende hasta la ${KAPI_FORM_SCHEMA_VERSION}.`
    );
    this.name = "KapiFormSchemaError";
    this.code = code;
    this.found = found;
    this.supported = KAPI_FORM_SCHEMA_VERSION;
  }
}

/**
 * Lleva un cuestionario guardado a la versión actual del esquema. Hoy existe una sola versión, así
 * que devuelve el mismo objeto; es el lugar donde van a vivir las migraciones cuando haya otra.
 * Lanza `KapiFormSchemaError` si el valor no es un cuestionario o si su versión es desconocida.
 * No revisa la estructura: para eso está `validateQuestionnaire`.
 */
export const migrateQuestionnaire = (input: unknown): KapiQuestionnaire => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new KapiFormSchemaError("not_a_questionnaire", undefined);
  }
  const version: unknown = (input as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version !== "number") throw new KapiFormSchemaError("not_a_questionnaire", version);
  if (version !== KAPI_FORM_SCHEMA_VERSION) throw new KapiFormSchemaError("unsupported_version", version);
  return input as KapiQuestionnaire;
};

/** Qué tan a fondo revisa `validateQuestionnaire`. */
export type KapiFormValidateOptions = {
  /**
   * Con `true` revisa sólo lo que rompería un editor o los datos: versión, ids, tipos conocidos y
   * el nombre de las listas. Un borrador puede estar incompleto.
   * @default false
   */
  draft?: boolean | undefined;
};

const ID = /^[a-z0-9][a-z0-9_]{0,39}$/;

const isBlankText = (text: KapiFormText | undefined | null): boolean => {
  if (text === undefined || text === null) return true;
  if (typeof text === "string") return text.trim() === "";
  const values = Object.values(text);
  return values.length === 0 || values.some((value) => typeof value !== "string" || value.trim() === "");
};

const textsOf = (text: KapiFormText | undefined | null): string[] => {
  if (text === undefined || text === null) return [];
  return typeof text === "string" ? [text] : Object.values(text).filter((value) => typeof value === "string");
};

const isWhole = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);
const isFinite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

const validScale = (scale: KapiFormScale | undefined | null, preset?: KapiFormScalePreset): boolean => {
  if (scale === undefined || scale === null) return false;
  if (!isWhole(scale.from) || !isWhole(scale.to)) return false;
  if (scale.from < 0 || scale.to > 10 || scale.from >= scale.to) return false;
  if (preset === undefined || preset === "semantic") return true;
  const fixed = KAPI_FORM_SCALE_PRESETS[preset];
  return fixed !== undefined && fixed.from === scale.from && fixed.to === scale.to;
};

const optionsOf = (question: KapiFormQuestion): KapiFormOption[] =>
  "options" in question && Array.isArray(question.options) ? question.options : [];

/** Si un valor de condición es una respuesta posible de esa pregunta. */
const valueFits = (question: KapiFormQuestion, value: string | undefined): boolean => {
  const text = value ?? "";
  switch (question.type) {
    case "number":
    case "scale":
      return parseFormNumber(text) !== null;
    case "date":
      return isFormDate(text);
    case "yes_no":
      return text === "yes" || text === "no";
    case "single_choice":
    case "multiple_choice":
      return (
        optionsOf(question).some((o) => o.id === text) ||
        (question.other === true && text === KAPI_FORM_OTHER_ID)
      );
    default:
      return text.trim() !== "";
  }
};

/** Una pregunta que ya pasó, con la sección repetida a la que pertenece (o `null`). */
type Earlier = { question: KapiFormQuestion; repeated: string | null; sectionIndex: number };

/**
 * Revisa la estructura de un cuestionario y devuelve cada regla rota con su ruta. Una lista vacía
 * quiere decir que se puede publicar. Son las mismas reglas que tiene que aplicar el backend que
 * lo guarda:
 *
 * - ids con minúsculas, números y guion bajo (hasta 40), sin repetir; `other` reservado;
 * - títulos y textos de opción escritos; al menos una pregunta para responder;
 * - lo que pide cada tipo: opciones, filas, una escala entre 0 y 10, un total, límites coherentes;
 * - reglas que miran una pregunta ANTERIOR, con una comparación que sirve para su tipo y un valor
 *   posible; una pregunta de una sección repetida sólo se puede mirar desde esa misma sección;
 * - plantillas `{{id}}` que nombran una pregunta anterior;
 * - una sección que mezcla sus preguntas no puede tener reglas ni plantillas entre ellas.
 */
export const validateQuestionnaire = (
  questionnaire: KapiQuestionnaire,
  options: KapiFormValidateOptions = {}
): KapiFormSchemaIssue[] => {
  const strict = options.draft !== true;
  const issues: KapiFormSchemaIssue[] = [];
  const add = (path: string, code: KapiFormSchemaIssueCode): void => {
    issues.push({ path, code });
  };

  const checkId = (path: string, id: unknown, used: Set<string> | null): void => {
    if (typeof id !== "string" || !ID.test(id)) add(path, "invalid_id");
    else if (used?.has(id) === true) add(path, "duplicate_id");
    if (used !== null && typeof id === "string") used.add(id);
  };

  const checkOptions = (path: string, list: KapiFormOption[] | undefined, reserved: boolean): void => {
    const used = new Set<string>();
    (list ?? []).forEach((option, i) => {
      const at = `${path}[${i}]`;
      checkId(`${at}.id`, option.id, used);
      if (reserved && option.id === KAPI_FORM_OTHER_ID) add(`${at}.id`, "reserved_id");
      if (!strict) return;
      if (isBlankText(option.label)) add(`${at}.label`, "missing_label");
      if (option.image !== undefined && option.image !== null) {
        if (typeof option.image.src !== "string" || option.image.src.trim() === "")
          add(`${at}.image.src`, "missing_image_src");
        if (isBlankText(option.image.alt)) add(`${at}.image.alt`, "missing_image_alt");
      }
    });
  };

  const earlier = new Map<string, Earlier>();
  const everyId = new Set<string>();
  const sections = Array.isArray(questionnaire?.sections) ? questionnaire.sections : [];
  for (const section of sections) for (const question of section.questions ?? []) everyId.add(question.id);

  /** Devuelve los índices de sección de las preguntas que la regla mira bien. */
  const checkRule = (
    path: string,
    rule: KapiFormRule | undefined | null,
    repeated: string | null
  ): number[] => {
    if (rule === undefined || rule === null) return [];
    const seen: number[] = [];
    if (rule.combine !== "all" && rule.combine !== "any") add(`${path}.combine`, "invalid_combine");
    const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
    if (conditions.length === 0) add(`${path}.conditions`, "no_conditions");
    conditions.forEach((condition, i) => {
      const at = `${path}.conditions[${i}]`;
      const target = earlier.get(condition.question);
      if (target === undefined) return add(`${at}.question`, "unknown_question");
      if (target.repeated !== null && target.repeated !== repeated)
        return add(`${at}.question`, "other_repeated_section");
      seen.push(target.sectionIndex);
      if (!(KAPI_FORM_OPERATORS_BY_TYPE[target.question.type] ?? []).includes(condition.operator)) {
        return add(`${at}.operator`, "invalid_operator");
      }
      if (condition.operator !== "answered" && !valueFits(target.question, condition.value))
        add(`${at}.value`, "invalid_value");
    });
    return seen;
  };

  /** Devuelve los índices de sección de las preguntas que el texto nombra bien en sus plantillas. */
  const checkPipes = (
    path: string,
    text: KapiFormText | undefined | null,
    repeated: string | null
  ): number[] => {
    const seen: number[] = [];
    for (const name of textsOf(text).flatMap(listPipeTokens)) {
      // Lo que no nombra una pregunta queda como texto: no es un error.
      if (name === KAPI_FORM_ELEMENT_TOKEN || !everyId.has(name)) continue;
      const target = earlier.get(name);
      if (target === undefined || (target.repeated !== null && target.repeated !== repeated))
        add(path, "pipe_forward");
      else seen.push(target.sectionIndex);
    }
    return seen;
  };

  const checkQuestion = (path: string, q: KapiFormQuestion): void => {
    if (isBlankText(q.title)) add(`${path}.title`, "missing_title");
    switch (q.type) {
      case "number":
        if (isFinite(q.min) && isFinite(q.max) && q.min > q.max) add(`${path}.min`, "min_above_max");
        break;
      case "date":
        if (q.min !== undefined && !isFormDate(q.min)) add(`${path}.min`, "invalid_date");
        if (q.max !== undefined && !isFormDate(q.max)) add(`${path}.max`, "invalid_date");
        if (isFormDate(q.min) && isFormDate(q.max) && q.min > q.max) add(`${path}.min`, "min_above_max");
        break;
      case "single_choice":
        if (optionsOf(q).length < (q.other === true ? 1 : 2)) add(`${path}.options`, "too_few_options");
        break;
      case "multiple_choice": {
        if (isFinite(q.min) && isFinite(q.max) && q.min > q.max) add(`${path}.min`, "min_above_max");
        if (optionsOf(q).length < (q.other === true ? 1 : 2)) add(`${path}.options`, "too_few_options");
        const choices = optionsOf(q).length + (q.other === true ? 1 : 0);
        if (q.min !== undefined && (!isWhole(q.min) || q.min < 1 || q.min > choices))
          add(`${path}.min`, "invalid_count");
        if (q.max !== undefined && (!isWhole(q.max) || q.max < 1 || q.max > choices))
          add(`${path}.max`, "invalid_count");
        break;
      }
      case "scale":
        if (!validScale(q)) add(`${path}.from`, "invalid_scale");
        else if (!validScale(q, q.preset)) add(`${path}.preset`, "invalid_scale");
        break;
      case "matrix": {
        if ((q.rows ?? []).length === 0) add(`${path}.rows`, "no_rows");
        const hasScale = q.scale !== undefined && q.scale !== null;
        if (hasScale && optionsOf(q).length > 0) add(`${path}.scale`, "scale_and_options");
        else if (hasScale) {
          if (!validScale(q.scale)) add(`${path}.scale`, "invalid_scale");
          if (q.multiple === true) add(`${path}.multiple`, "multiple_needs_options");
        } else if (optionsOf(q).length < 2) add(`${path}.options`, "too_few_options");
        break;
      }
      case "ranking":
        if (optionsOf(q).length < 2) add(`${path}.options`, "too_few_options");
        if (q.max !== undefined && (!isWhole(q.max) || q.max < 1 || q.max > optionsOf(q).length)) {
          add(`${path}.max`, "invalid_count");
        }
        break;
      case "constant_sum":
        if (optionsOf(q).length < 2) add(`${path}.options`, "too_few_options");
        if (!isFinite(q.total) || q.total <= 0) add(`${path}.total`, "invalid_total");
        break;
      case "file":
        if (q.maxFiles !== undefined && (!isWhole(q.maxFiles) || q.maxFiles < 1))
          add(`${path}.maxFiles`, "invalid_count");
        if (q.maxSizeMb !== undefined && (!isFinite(q.maxSizeMb) || q.maxSizeMb <= 0))
          add(`${path}.maxSizeMb`, "invalid_limit");
        break;
      case "consent":
        if (isBlankText(q.statement)) add(`${path}.statement`, "missing_statement");
        break;
      default:
        break;
    }
  };

  if (questionnaire?.schemaVersion !== KAPI_FORM_SCHEMA_VERSION) add("schemaVersion", "unsupported_version");
  if (strict && isBlankText(questionnaire?.title)) add("title", "missing_title");

  const sectionIds = new Set<string>();
  const questionIds = new Set<string>();
  let total = 0;
  let answerable = 0;

  sections.forEach((section, i) => {
    const path = `sections[${i}]`;
    checkId(`${path}.id`, section.id, sectionIds);
    const repeated = section.repeatFor !== undefined && section.repeatFor !== null ? section.id : null;
    if (repeated !== null && !ID.test(String(section.repeatFor?.list ?? "")))
      add(`${path}.repeatFor.list`, "invalid_list_name");
    const questions = Array.isArray(section.questions) ? section.questions : [];
    if (strict) {
      if (isBlankText(section.title)) add(`${path}.title`, "missing_title");
      if (questions.length === 0) add(`${path}.questions`, "no_questions");
      // La regla de una sección no puede mirar dentro de una sección repetida, tampoco de la propia.
      checkRule(`${path}.visibleIf`, section.visibleIf, null);
    }
    let dependsOnOwnSection = false;
    questions.forEach((question, j) => {
      const at = `${path}.questions[${j}]`;
      total++;
      if (questionIds.has(question.id)) add(`${at}.id`, "duplicate_id");
      else checkId(`${at}.id`, question.id, null);
      questionIds.add(question.id);
      const known = Object.prototype.hasOwnProperty.call(KAPI_FORM_OPERATORS_BY_TYPE, question.type);
      if (!known) add(`${at}.type`, "unknown_type");
      const reserved = question.type === "single_choice" || question.type === "multiple_choice";
      checkOptions(`${at}.options`, optionsOf(question), reserved);
      if (question.type === "matrix") checkOptions(`${at}.rows`, question.rows, false);
      if (strict) {
        checkQuestion(at, question);
        const looked = [
          ...checkRule(`${at}.visibleIf`, question.visibleIf, repeated),
          ...checkPipes(`${at}.title`, question.title, repeated),
          ...checkPipes(`${at}.help`, question.help, repeated),
          ...(question.type === "consent" ? checkPipes(`${at}.statement`, question.statement, repeated) : [])
        ];
        if (looked.includes(i)) dependsOnOwnSection = true;
      }
      if (known && question.type !== "info") {
        answerable++;
        earlier.set(question.id, { question, repeated, sectionIndex: i });
      }
    });
    // Mezcladas, «anterior» deja de valer dentro de la sección: una pregunta podría salir antes
    // que aquella de la que depende.
    if (strict && section.shuffleQuestions === true && dependsOnOwnSection)
      add(`${path}.shuffleQuestions`, "shuffle_breaks_order");
  });

  if (total > KAPI_FORM_MAX_QUESTIONS) add("sections", "too_many_questions");
  if (strict && answerable === 0) add("sections", "no_answerable_question");
  return issues;
};
