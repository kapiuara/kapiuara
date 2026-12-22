// Revisar UNA respuesta: decide si sirve, si no hay respuesta o si está mal, y la deja normalizada.
//
// Es la mitad del evaluador que no sabe de visibilidad ni de secciones. Vive aparte porque el
// recorrido la necesita sola (revisar un campo al salir de él) y porque así cada tipo de pregunta
// tiene sus reglas en un solo lugar.
import { readOwn, writeOwn } from "./own";
import { trimFormSpace } from "./unicodeLogic";
import { KAPI_FORM_MAX_LONG_TEXT, KAPI_FORM_MAX_SHORT_TEXT, KAPI_FORM_OTHER_ID } from "./model";
import type {
  KapiFormAnswerCheck,
  KapiFormCell,
  KapiFormConstantSumQuestion,
  KapiFormErrorCode,
  KapiFormErrorParams,
  KapiFormFile,
  KapiFormFileQuestion,
  KapiFormMatrixQuestion,
  KapiFormMultipleChoiceQuestion,
  KapiFormOption,
  KapiFormQuestion,
  KapiFormRankingQuestion,
  KapiFormScale,
  KapiFormValue
} from "./model";

const BYTES_PER_MB = 1024 * 1024;

/** Cuánto puede alejarse una suma del total por redondeo de punto flotante y seguir valiendo. */
export const KAPI_FORM_SUM_TOLERANCE = 1e-9;

const EMPTY: KapiFormAnswerCheck = { status: "empty" };
const valid = (value: KapiFormValue): KapiFormAnswerCheck => ({ status: "valid", value });
const invalid = (code: KapiFormErrorCode, params?: KapiFormErrorParams): KapiFormAnswerCheck =>
  params === undefined ? { status: "invalid", code } : { status: "invalid", code, params };

/**
 * Deja un texto como se guarda: sin caracteres de control (salvo salto de línea y tabulación) y
 * sin espacios a los costados. Qué es un espacio lo decide `unicode.IsSpace` de Go, no `trim()`:
 * U+0085 se recorta y U+FEFF se conserva.
 */
export const cleanFormText = (text: string | undefined | null): string =>
  trimFormSpace(
    // eslint-disable-next-line no-control-regex
    (typeof text === "string" ? text : "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
  );

/** El largo en puntos de código Unicode: un emoji cuenta uno, no dos. */
const codePoints = (text: string): number => [...text].length;

const isNumber = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** Una fecha `AAAA-MM-DD` que existe en el calendario. */
export const isFormDate = (text: unknown): text is string => {
  if (typeof text !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
  return day <= days;
};

const hasOption = (options: readonly KapiFormOption[] | undefined, id: string): boolean =>
  (options ?? []).some((option) => option.id === id);

const inScale = (scale: KapiFormScale | undefined, n: unknown): n is number =>
  scale !== undefined && isNumber(n) && Number.isInteger(n) && n >= scale.from && n <= scale.to;

const range = (min: string | number | undefined, max: string | number | undefined): KapiFormErrorParams => ({
  ...(min !== undefined && { min }),
  ...(max !== undefined && { max })
});

const outside = <T extends string | number>(n: T, min: T | undefined, max: T | undefined): boolean =>
  (min !== undefined && n < min) || (max !== undefined && n > max);

const keysOf = (record: unknown): string[] =>
  record !== null && typeof record === "object" && !Array.isArray(record) ? Object.keys(record) : [];

const lengthOf = (list: unknown): number => (Array.isArray(list) ? list.length : 0);

/** Sin ningún campo con contenido, no hay respuesta. Un campo de otro tipo sí cuenta: es una respuesta mal formada. */
const isBlank = (v: KapiFormValue | undefined | null): v is undefined | null =>
  v === undefined ||
  v === null ||
  (v.text == null &&
    v.number == null &&
    v.date == null &&
    v.yesNo == null &&
    v.option == null &&
    v.other == null &&
    v.accepted == null &&
    lengthOf(v.options) === 0 &&
    lengthOf(v.order) === 0 &&
    lengthOf(v.files) === 0 &&
    keysOf(v.rows).length === 0 &&
    keysOf(v.amounts).length === 0);

const withOther = (value: KapiFormValue, other: string | undefined): KapiFormAnswerCheck => {
  const text = cleanFormText(other);
  if (text === "") return invalid("other");
  if (codePoints(text) > KAPI_FORM_MAX_SHORT_TEXT)
    return invalid("too_long", { max: KAPI_FORM_MAX_SHORT_TEXT });
  return valid({ ...value, other: text });
};

const checkText = (v: KapiFormValue, max: number): KapiFormAnswerCheck => {
  if (typeof v.text !== "string") return invalid("format");
  const text = cleanFormText(v.text);
  if (text === "") return EMPTY;
  return codePoints(text) > max ? invalid("too_long", { max }) : valid({ text });
};

const checkMultipleChoice = (q: KapiFormMultipleChoiceQuestion, v: KapiFormValue): KapiFormAnswerCheck => {
  const chosen = v.options;
  if (!Array.isArray(chosen) || chosen.length === 0) return invalid("format");
  const marked = new Set<string>();
  for (const id of chosen) {
    const known = hasOption(q.options, id) || (id === KAPI_FORM_OTHER_ID && q.other === true);
    if (marked.has(id) || !known) return invalid("option");
    marked.add(id);
  }
  if (outside(chosen.length, q.min, q.max)) return invalid("count", range(q.min, q.max));
  // Se guarda en el orden de la pregunta, no en el que se marcó: dos respuestas iguales quedan iguales.
  const ordered = (q.options ?? []).map((option) => option.id).filter((id) => marked.has(id));
  return marked.has(KAPI_FORM_OTHER_ID)
    ? withOther({ options: [...ordered, KAPI_FORM_OTHER_ID] }, v.other)
    : valid({ options: ordered });
};

const isBlankCell = (cell: KapiFormCell | undefined | null): cell is undefined | null =>
  cell === undefined ||
  cell === null ||
  (cell.option == null && cell.number == null && lengthOf(cell.options) === 0);

/** La celda de una fila ya revisada, o el código de lo que tiene mal. */
const checkCell = (q: KapiFormMatrixQuestion, cell: KapiFormCell): KapiFormCell | KapiFormErrorCode => {
  if (q.scale !== undefined) return inScale(q.scale, cell.number) ? { number: cell.number } : "range";
  if (q.multiple !== true) {
    return typeof cell.option === "string" && hasOption(q.options, cell.option)
      ? { option: cell.option }
      : "option";
  }
  const chosen = cell.options;
  if (!Array.isArray(chosen) || chosen.length === 0) return "option";
  const marked = new Set(chosen);
  if (marked.size < chosen.length || chosen.some((id) => !hasOption(q.options, id))) return "option";
  return { options: (q.options ?? []).map((option) => option.id).filter((id) => marked.has(id)) };
};

const checkMatrix = (q: KapiFormMatrixQuestion, v: KapiFormValue): KapiFormAnswerCheck => {
  const rows: Record<string, KapiFormCell> = {};
  let count = 0;
  for (const row of q.rows ?? []) {
    const cell = readOwn(v.rows, row.id);
    if (isBlankCell(cell)) continue;
    const checked = checkCell(q, cell);
    if (typeof checked === "string") {
      return checked === "range" ? invalid("range", range(q.scale?.from, q.scale?.to)) : invalid(checked);
    }
    writeOwn(rows, row.id, checked);
    count++;
  }
  if (count === 0) return EMPTY;
  // Una matriz obligatoria pide todas las filas; una opcional puede quedar a medias.
  if (q.required === true && count < (q.rows ?? []).length) return invalid("incomplete");
  return valid({ rows });
};

const checkRanking = (q: KapiFormRankingQuestion, v: KapiFormValue): KapiFormAnswerCheck => {
  const order = v.order;
  if (!Array.isArray(order) || order.length === 0) return invalid("format");
  if (new Set(order).size < order.length || order.some((id) => !hasOption(q.options, id)))
    return invalid("option");
  const total = (q.options ?? []).length;
  const wanted = q.max === undefined ? total : Math.min(q.max, total);
  if (order.length > wanted) return invalid("count", { max: wanted });
  return order.length < wanted ? invalid("incomplete") : valid({ order: [...order] });
};

const checkConstantSum = (q: KapiFormConstantSumQuestion, v: KapiFormValue): KapiFormAnswerCheck => {
  if (keysOf(v.amounts).length === 0) return invalid("format");
  const amounts: Record<string, number> = {};
  let count = 0;
  let sum = 0;
  for (const option of q.options ?? []) {
    const amount = readOwn(v.amounts, option.id);
    if (amount === undefined || amount === null) continue;
    if (!isNumber(amount) || amount < 0) return invalid("range", { min: 0 });
    writeOwn(amounts, option.id, amount);
    sum += amount;
    count++;
  }
  if (count === 0) return EMPTY;
  return Math.abs(sum - q.total) > KAPI_FORM_SUM_TOLERANCE
    ? invalid("sum", { total: q.total })
    : valid({ amounts });
};

const checkFiles = (q: KapiFormFileQuestion, v: KapiFormValue): KapiFormAnswerCheck => {
  const given = v.files;
  if (!Array.isArray(given) || given.length === 0) return invalid("format");
  const files: KapiFormFile[] = [];
  const seen = new Set<string>();
  for (const file of given) {
    if (file === null || typeof file !== "object" || typeof file.id !== "string") return invalid("format");
    const name = cleanFormText(file.name);
    const sized = file.size !== undefined && file.size !== null;
    if (file.id === "" || name === "" || seen.has(file.id)) return invalid("format");
    if (sized && (!isNumber(file.size) || file.size < 0)) return invalid("format");
    seen.add(file.id);
    files.push(isNumber(file.size) ? { id: file.id, name, size: file.size } : { id: file.id, name });
  }
  const maxFiles = q.maxFiles ?? 1;
  if (files.length > maxFiles) return invalid("count", { max: maxFiles });
  const maxSizeMb = q.maxSizeMb;
  if (
    maxSizeMb !== undefined &&
    files.some((f) => f.size !== undefined && f.size > maxSizeMb * BYTES_PER_MB)
  ) {
    return invalid("size", { maxSizeMb });
  }
  return valid({ files });
};

/**
 * Revisa y normaliza la respuesta a una pregunta. No decide si la pregunta es obligatoria ni si
 * está visible: eso lo hace `evaluateQuestionnaire`, que la llama por cada pregunta visible.
 */
export const checkFormAnswer = (
  question: KapiFormQuestion,
  value: KapiFormValue | undefined | null
): KapiFormAnswerCheck => {
  if (isBlank(value)) return EMPTY;
  switch (question.type) {
    case "short_text":
      return checkText(value, KAPI_FORM_MAX_SHORT_TEXT);
    case "long_text":
      return checkText(value, KAPI_FORM_MAX_LONG_TEXT);
    case "number":
      if (!isNumber(value.number)) return invalid("format");
      return outside(value.number, question.min, question.max)
        ? invalid("range", range(question.min, question.max))
        : valid({ number: value.number });
    case "scale":
      if (!isNumber(value.number)) return invalid("format");
      return inScale(question, value.number)
        ? valid({ number: value.number })
        : invalid("range", range(question.from, question.to));
    case "date":
      if (!isFormDate(value.date)) return invalid("format");
      return outside(value.date, question.min, question.max)
        ? invalid("range", range(question.min, question.max))
        : valid({ date: value.date });
    case "yes_no":
      return typeof value.yesNo === "boolean" ? valid({ yesNo: value.yesNo }) : invalid("format");
    case "single_choice":
      if (typeof value.option !== "string") return invalid("format");
      if (value.option === KAPI_FORM_OTHER_ID && question.other === true) {
        return withOther({ option: value.option }, value.other);
      }
      return hasOption(question.options, value.option) ? valid({ option: value.option }) : invalid("option");
    case "multiple_choice":
      return checkMultipleChoice(question, value);
    case "matrix":
      return checkMatrix(question, value);
    case "ranking":
      return checkRanking(question, value);
    case "constant_sum":
      return checkConstantSum(question, value);
    case "file":
      return checkFiles(question, value);
    case "consent":
      if (typeof value.accepted !== "boolean") return invalid("format");
      // No aceptar es no responder: si es obligatorio, lo reclama el evaluador.
      return value.accepted ? valid({ accepted: true }) : EMPTY;
    default:
      // Un bloque informativo, o un tipo que este paquete no conoce: no hay nada que guardar.
      return EMPTY;
  }
};
