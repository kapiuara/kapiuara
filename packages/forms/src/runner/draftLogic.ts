// La forma de un borrador guardado: lo que se lee de `localStorage` pudo escribirlo otra versión
// del paquete, otra app o una mano, así que se revisa antes de entregarlo como respuestas.
import type { KapiFormAnswers, KapiQuestionnaire } from "../model";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isRecordOf = (value: unknown, check: (item: unknown) => boolean): boolean =>
  isRecord(value) && Object.values(value).every(check);

const isRepeatedElement = (value: unknown): boolean =>
  isRecord(value) &&
  (value.notApplicable === undefined || typeof value.notApplicable === "boolean") &&
  (value.answers === undefined || isRecordOf(value.answers, isRecord));

/**
 * Si un valor tiene la forma de `KapiFormAnswers`: un objeto con `answers` (un objeto por pregunta)
 * y, si está, `repeated` por sección y elemento. No revisa cada respuesta: eso lo hace el
 * evaluador, que descarta lo que no sirve.
 */
export const isFormAnswers = (value: unknown): value is KapiFormAnswers =>
  isRecord(value) &&
  isRecordOf(value.answers, isRecord) &&
  (value.repeated === undefined ||
    isRecordOf(value.repeated, (elements) => isRecordOf(elements, isRepeatedElement)));

/**
 * La huella con la que se guarda un borrador cuando la app no pasa una versión: el id del
 * cuestionario y la versión del esquema. Un cuestionario con otro id descarta el borrador.
 */
export const defaultDraftVersion = (questionnaire: Pick<KapiQuestionnaire, "id" | "schemaVersion">): string =>
  `${questionnaire.id ?? ""}@${questionnaire.schemaVersion}`;
