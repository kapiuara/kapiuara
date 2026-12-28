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
  KapiFormOperator,
  KapiFormOption,
  KapiFormQuestion,
  KapiFormRule,
  KapiFormScale,
  KapiFormScalePreset,
  KapiFormSchemaIssue,
  KapiFormSchemaIssueCode,
  KapiFormSection,
  KapiFormText,
  KapiQuestionnaire
} from "./model";
import { nestSections } from "./nestLogic";
import { KAPI_FORM_ELEMENT_TOKEN, listPipeTokens } from "./textLogic";
import { trimFormSpace } from "./unicodeLogic";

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
        ? "El valor no es un cuestionario: falta el objeto, su schemaVersion o su lista de secciones."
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
 * Lanza `KapiFormSchemaError` si el valor no es un cuestionario (no es un objeto, no trae
 * `schemaVersion` o no trae una lista `sections`) o si su versión es desconocida. La versión se
 * mira primero: un documento de una versión más nueva puede tener otra forma.
 * No revisa la estructura: para eso está `validateQuestionnaire`.
 */
export const migrateQuestionnaire = (input: unknown): KapiQuestionnaire => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new KapiFormSchemaError("not_a_questionnaire", undefined);
  }
  const version: unknown = (input as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version !== "number") throw new KapiFormSchemaError("not_a_questionnaire", version);
  if (version !== KAPI_FORM_SCHEMA_VERSION) throw new KapiFormSchemaError("unsupported_version", version);
  if (!Array.isArray((input as { sections?: unknown }).sections)) {
    throw new KapiFormSchemaError("not_a_questionnaire", version);
  }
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

/** Un objeto de JSON: ni `null`, ni una lista, ni un valor suelto. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Vacío como lo decide el backend: los espacios son los de `strings.TrimSpace` de Go. */
const isBlankString = (text: unknown): boolean => typeof text !== "string" || trimFormSpace(text) === "";

const isBlankText = (text: KapiFormText | undefined | null): boolean => {
  if (text === undefined || text === null) return true;
  if (typeof text === "string") return isBlankString(text);
  const values = Object.values(text);
  return values.length === 0 || values.some(isBlankString);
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

/** Las opciones tal como vinieron: puede haber cualquier cosa adentro. */
const rawOptionsOf = (question: KapiFormQuestion): unknown[] =>
  "options" in question ? listOf(question.options) : [];

/** Las opciones que son un objeto. Lo demás lo reclama `checkOptions` con su lugar en la lista. */
const optionsOf = (question: KapiFormQuestion): KapiFormOption[] =>
  rawOptionsOf(question).filter(isRecord) as KapiFormOption[];

/** Si un valor de condición es una respuesta posible de esa pregunta. */
const valueFits = (question: KapiFormQuestion, value: unknown): boolean => {
  const text = typeof value === "string" ? value : "";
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
      return trimFormSpace(text) !== "";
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
 * - una sección dentro de otra (`repeatFor.within`) va justo después de ella, y las dos se repiten;
 * - plantillas `{{id}}` que nombran una pregunta anterior, y `{{element.label}}` sólo dentro de
 *   una sección repetida;
 * - una sección que mezcla sus preguntas no puede tener reglas ni plantillas entre ellas; las
 *   secciones no se mezclan.
 *
 * No lanza nunca: lo que no tiene forma de cuestionario (una sección `null`, una opción que es un
 * número) sale en la lista como cualquier otro problema, con el código `not_an_object`.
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

  const checkOptions = (path: string, list: unknown, reserved: boolean): void => {
    const used = new Set<string>();
    listOf(list).forEach((entry, i) => {
      const at = `${path}[${i}]`;
      if (!isRecord(entry)) return add(at, "not_an_object");
      const option = entry as KapiFormOption;
      checkId(`${at}.id`, option.id, used);
      if (reserved && option.id === KAPI_FORM_OTHER_ID) add(`${at}.id`, "reserved_id");
      if (!strict) return;
      if (isBlankText(option.label)) add(`${at}.label`, "missing_label");
      if (option.image !== undefined && option.image !== null) {
        if (isBlankString(option.image.src)) add(`${at}.image.src`, "missing_image_src");
        if (isBlankText(option.image.alt)) add(`${at}.image.alt`, "missing_image_alt");
      }
    });
  };

  const earlier = new Map<string, Earlier>();
  const everyId = new Set<string>();
  const sections = listOf(questionnaire?.sections);
  for (const section of sections) {
    if (!isRecord(section)) continue;
    for (const question of listOf(section["questions"])) {
      if (isRecord(question) && typeof question["id"] === "string") everyId.add(question["id"]);
    }
  }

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
    conditions.forEach((condition: unknown, i) => {
      const at = `${path}.conditions[${i}]`;
      if (!isRecord(condition)) return add(at, "not_an_object");
      const target = earlier.get(condition["question"] as string);
      if (target === undefined) return add(`${at}.question`, "unknown_question");
      if (target.repeated !== null && target.repeated !== repeated)
        return add(`${at}.question`, "other_repeated_section");
      seen.push(target.sectionIndex);
      const operator = condition["operator"] as KapiFormOperator;
      if (!(KAPI_FORM_OPERATORS_BY_TYPE[target.question.type] ?? []).includes(operator)) {
        return add(`${at}.operator`, "invalid_operator");
      }
      if (operator !== "answered" && !valueFits(target.question, condition["value"]))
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
      if (name === KAPI_FORM_ELEMENT_TOKEN) {
        // Fuera de una sección repetida no hay elemento: la plantilla quedaría escrita tal cual.
        if (repeated === null) add(path, "element_outside_repeated");
        continue;
      }
      if (!everyId.has(name)) {
        // No nombra ninguna pregunta: casi siempre un id mal escrito, y también quedaría tal cual.
        add(path, "unknown_pipe");
        continue;
      }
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
        if (listOf(q.rows).length === 0) add(`${path}.rows`, "no_rows");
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
  // El tipo ya lo prohíbe (`shuffleSections?: never`); esto es para el JSON que no pasó por el tipo.
  if (strict && (questionnaire as { shuffleSections?: unknown } | null)?.shuffleSections === true)
    add("shuffleSections", "shuffle_sections");

  const sectionIds = new Set<string>();
  const questionIds = new Set<string>();
  let total = 0;
  let answerable = 0;

  const nest = nestSections(sections.map((s) => (isRecord(s) ? (s as KapiFormSection) : undefined)));

  sections.forEach((entry, i) => {
    const path = `sections[${i}]`;
    if (!isRecord(entry)) return add(path, "not_an_object");
    const section = entry as KapiFormSection;
    checkId(`${path}.id`, section.id, sectionIds);
    const repeated = section.repeatFor !== undefined && section.repeatFor !== null ? section.id : null;
    if (repeated !== null && !ID.test(String(section.repeatFor?.list ?? "")))
      add(`${path}.repeatFor.list`, "invalid_list_name");
    const questions = listOf(section.questions);
    if (strict) {
      if (isBlankText(section.title)) add(`${path}.title`, "missing_title");
      if (questions.length === 0) add(`${path}.questions`, "no_questions");
      const within = section.repeatFor?.within ?? null;
      if (within !== null && nest[i]?.parent === null) add(`${path}.repeatFor.within`, "invalid_within");
      // La regla de una sección no puede mirar dentro de una sección repetida, tampoco de la propia.
      checkRule(`${path}.visibleIf`, section.visibleIf, null);
    }
    let dependsOnOwnSection = false;
    questions.forEach((asked, j) => {
      const at = `${path}.questions[${j}]`;
      total++;
      if (!isRecord(asked)) return add(at, "not_an_object");
      const question = asked as KapiFormQuestion;
      if (questionIds.has(question.id)) add(`${at}.id`, "duplicate_id");
      else checkId(`${at}.id`, question.id, null);
      questionIds.add(question.id);
      const known = Object.prototype.hasOwnProperty.call(KAPI_FORM_OPERATORS_BY_TYPE, question.type);
      if (!known) add(`${at}.type`, "unknown_type");
      const reserved = question.type === "single_choice" || question.type === "multiple_choice";
      checkOptions(`${at}.options`, rawOptionsOf(question), reserved);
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
