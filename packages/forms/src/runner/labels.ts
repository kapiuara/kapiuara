// Todos los textos del recorrido, la portada, la revisión, los estados terminales y los errores.
// Español neutro, con tuteo. Un texto con números es una función.

import type { KapiFormQuestion } from "../model";

/** Un límite de un error: un número, o una fecha ya escrita para leer. */
export type KapiQuestionnaireLimit = number | string | undefined;

/**
 * El texto de un error que no lleva números: uno fijo, o una función que recibe la pregunta para
 * decir algo distinto según su tipo («Escribe un número», «Escribe una fecha válida»).
 */
export type KapiQuestionnaireErrorText = string | ((question: KapiFormQuestion) => string);

/** Los textos de `KapiQuestionnaireRunner`, `KapiQuestionnaireCover` y `KapiQuestionnaireStatus`. */
export type KapiQuestionnaireLabels = {
  /** Botón que arranca el cuestionario desde la portada. */
  start: string;
  /** El mismo botón cuando ya hay respuestas guardadas. */
  resume: string;
  /** Cuántas preguntas tiene, en la portada. */
  questionCount: (count: number) => string;
  /** Cuánto lleva responderlo, en la portada. */
  estimatedTime: (minutes: number) => string;
  /** Aviso de la portada cuando las respuestas son anónimas. */
  anonymousNotice: string;
  /** Aviso de la portada cuando las respuestas quedan asociadas a la persona. */
  identifiedNotice: string;

  /** Botón que vuelve al paso anterior. */
  previous: string;
  /** Botón que valida el paso y avanza. */
  next: string;
  /** Botón del último paso, cuando hay revisión. */
  review: string;
  /** Botón que envía las respuestas. */
  submit: string;
  /** El avance en modo `section`. */
  stepProgress: (current: number, total: number) => string;
  /** El avance en modo `question`. */
  questionProgress: (current: number, total: number) => string;
  /** El avance por respondidas, para lectores de pantalla. */
  answeredProgress: (answered: number, answerable: number) => string;
  /** El título de una pregunta con su número. */
  numberedTitle: (number: number, title: string) => string;
  /** El encabezado de una sección repetida cuyo título no nombra al elemento. */
  repeatedHeading: (title: string, element: string) => string;
  /** La casilla que saltea un elemento de una sección repetida, cuando el cuestionario no trae un texto. */
  notApplicable: string;
  /** Lo que se lee en un paso salteado. */
  notApplicableNote: string;

  /** «Sí», en una pregunta de sí o no. */
  yes: string;
  /** «No», en una pregunta de sí o no. */
  no: string;
  /** La opción «Otro», cuando la pregunta no trae un texto. */
  other: string;
  /** El nombre del campo donde se escribe «Otro». */
  otherField: string;
  /** El texto de una lista desplegable sin elección. */
  selectPlaceholder: string;
  /** La casilla de un consentimiento. */
  consentAccept: string;
  /** Extremo bajo de una escala NPS sin textos propios. */
  npsStart: string;
  /** Extremo alto de una escala NPS sin textos propios. */
  npsEnd: string;
  /** Los cinco puntos de una escala de acuerdo sin textos propios, del más bajo al más alto. */
  likert5: readonly [string, string, string, string, string];
  /** Los siete puntos de una escala de acuerdo sin textos propios, del más bajo al más alto. */
  likert7: readonly [string, string, string, string, string, string, string];
  /** Pista de una pregunta de archivo con tamaño máximo. */
  fileMaxSize: (maxSizeMb: number) => string;
  /** Mientras la app sube un archivo. El control lo completa: «Subiendo…» en la fila, «Subiendo informe.pdf» en su barra. */
  fileUploading: string;
  /** La subida falló: el mensaje de la fila de ese archivo. */
  fileUploadError: string;
  /** La app no pasó `onUpload`: la pregunta de archivo no se puede responder. */
  fileUnavailable: string;
  /**
   * Botón que quita un archivo de la lista. El control arma el nombre como «prefijo + nombre» y no
   * acepta una función por archivo: de este texto se usa lo que va antes del nombre («Quitar»), así
   * que el nombre tiene que ir al final. Si va en otro lugar («Quitar X de la lista»), el texto no
   * se puede respetar y el botón lleva el del control (`fileUpload.remove` del `KapiLocaleProvider`).
   */
  fileRemove: (name: string) => string;
  /**
   * Botón que deja sin responder una pregunta opcional ya respondida, en los tipos que no se pueden
   * vaciar desde su propio control (sí o no, opción única, escala, matriz y orden). Es el texto que
   * se ve; el nombre accesible le suma el título de la pregunta.
   */
  clearAnswer: string;

  /** Título del resumen de errores de un paso. */
  errorSummaryTitle: string;
  /** Falta una respuesta obligatoria. Un texto, o una función de la pregunta. */
  errorRequired: KapiQuestionnaireErrorText;
  /** La respuesta no tiene la forma que espera la pregunta. Un texto, o una función de la pregunta. */
  errorFormat: KapiQuestionnaireErrorText;
  /** El texto es más largo que lo admitido. El último argumento es la pregunta. */
  errorTooLong: (max: number, question: KapiFormQuestion) => string;
  /** El valor queda fuera del rango. Puede faltar uno de los dos límites. El último argumento es la pregunta. */
  errorRange: (
    min: KapiQuestionnaireLimit,
    max: KapiQuestionnaireLimit,
    question: KapiFormQuestion
  ) => string;
  /** Se eligió algo que no está entre las opciones. Un texto, o una función de la pregunta. */
  errorOption: KapiQuestionnaireErrorText;
  /** Se eligió «Otro» y falta escribirlo. Un texto, o una función de la pregunta. */
  errorOther: KapiQuestionnaireErrorText;
  /**
   * La cantidad elegida queda fuera de lo admitido. Puede faltar uno de los dos límites. El último
   * argumento es la pregunta.
   */
  errorCount: (min: number | undefined, max: number | undefined, question: KapiFormQuestion) => string;
  /**
   * Falta completar una parte (filas de una matriz, lugares de un orden). Un texto, o una función
   * de la pregunta («Responde todas las filas», «Ordena todas las opciones»).
   */
  errorIncomplete: KapiQuestionnaireErrorText;
  /** Lo repartido no suma el total. El último argumento es la pregunta. */
  errorSum: (total: number, question: KapiFormQuestion) => string;
  /** Un archivo supera el tamaño máximo. El último argumento es la pregunta. */
  errorSize: (maxSizeMb: number, question: KapiFormQuestion) => string;

  /** Título del paso de revisión. */
  reviewTitle: string;
  /** Texto bajo el título de la revisión. */
  reviewDescription: string;
  /** Botón que vuelve a una sección desde la revisión. */
  edit: string;
  /** El nombre accesible de ese botón, con la sección. */
  editSection: (section: string) => string;
  /** Una pregunta opcional que quedó sin responder. */
  noAnswer: string;
  /** Un consentimiento aceptado, en la revisión. */
  accepted: string;
  /** El envío falló: título del aviso. */
  submitErrorTitle: string;
  /** El envío falló: qué hacer. */
  submitErrorDescription: string;

  /** Estado `submitted`: título. */
  statusSubmittedTitle: string;
  /** Estado `submitted`: detalle. */
  statusSubmittedDescription: string;
  /** Estado `closed`: título. */
  statusClosedTitle: string;
  /** Estado `closed`: detalle. */
  statusClosedDescription: string;
  /** Estado `not_open`: título. */
  statusNotOpenTitle: string;
  /** Estado `not_open`: detalle. */
  statusNotOpenDescription: string;
  /** Estado `already_answered`: título. */
  statusAlreadyAnsweredTitle: string;
  /** Estado `already_answered`: detalle. */
  statusAlreadyAnsweredDescription: string;
  /** Estado `not_found`: título. */
  statusNotFoundTitle: string;
  /** Estado `not_found`: detalle. */
  statusNotFoundDescription: string;
  /** Estado `expired`: título. */
  statusExpiredTitle: string;
  /** Estado `expired`: detalle. */
  statusExpiredDescription: string;
};

const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

/** Los errores sin números de `DEFAULT_QUESTIONNAIRE_LABELS`: ahí son siempre un texto fijo. */
type FixedErrorTexts = Record<
  "errorRequired" | "errorFormat" | "errorOption" | "errorOther" | "errorIncomplete",
  string
>;

export const DEFAULT_QUESTIONNAIRE_LABELS: Omit<KapiQuestionnaireLabels, keyof FixedErrorTexts> &
  FixedErrorTexts = {
  start: "Comenzar",
  resume: "Continuar",
  questionCount: (count) => `${count} ${plural(count, "pregunta", "preguntas")}`,
  estimatedTime: (minutes) => `Unos ${minutes} ${plural(minutes, "minuto", "minutos")}`,
  anonymousNotice: "Tus respuestas son anónimas: no se guardan junto con tu nombre.",
  identifiedNotice: "Tus respuestas se guardan junto con tu nombre.",

  previous: "Anterior",
  next: "Siguiente",
  review: "Revisar respuestas",
  submit: "Enviar",
  stepProgress: (current, total) => `Paso ${current} de ${total}`,
  questionProgress: (current, total) => `Pregunta ${current} de ${total}`,
  answeredProgress: (answered, answerable) =>
    `Respondiste ${answered} de ${answerable} ${plural(answerable, "pregunta", "preguntas")}.`,
  numberedTitle: (number, title) => `${number}. ${title}`,
  repeatedHeading: (title, element) => `${title}: ${element}`,
  notApplicable: "No corresponde",
  notApplicableNote: "Marcaste que no corresponde: no hay preguntas para responder en este paso.",

  yes: "Sí",
  no: "No",
  other: "Otro",
  otherField: "Escribe tu respuesta",
  selectPlaceholder: "Elige una opción",
  consentAccept: "Acepto",
  npsStart: "Nada probable",
  npsEnd: "Muy probable",
  likert5: [
    "Muy en desacuerdo",
    "En desacuerdo",
    "Ni de acuerdo ni en desacuerdo",
    "De acuerdo",
    "Muy de acuerdo"
  ],
  likert7: [
    "Totalmente en desacuerdo",
    "En desacuerdo",
    "Algo en desacuerdo",
    "Ni de acuerdo ni en desacuerdo",
    "Algo de acuerdo",
    "De acuerdo",
    "Totalmente de acuerdo"
  ],
  fileMaxSize: (maxSizeMb) => `Hasta ${maxSizeMb} MB por archivo.`,
  fileUploading: "Subiendo…",
  fileUploadError: "No se pudo subir el archivo. Vuelve a intentarlo.",
  fileUnavailable: "En este momento no se pueden adjuntar archivos.",
  fileRemove: (name) => `Quitar ${name}`,
  clearAnswer: "Borrar mi respuesta",

  errorSummaryTitle: "Revisa estas respuestas antes de seguir",
  errorRequired: "Responde esta pregunta.",
  errorFormat: "Revisa esta respuesta: no tiene la forma esperada.",
  errorTooLong: (max) => `Escribe hasta ${max} caracteres.`,
  errorRange: (min, max) =>
    min !== undefined && max !== undefined
      ? `Elige un valor entre ${min} y ${max}.`
      : min !== undefined
        ? `Elige un valor desde ${min}.`
        : max !== undefined
          ? `Elige un valor hasta ${max}.`
          : "Elige un valor dentro del rango.",
  errorOption: "Elige una de las opciones.",
  errorOther: "Escribe tu respuesta en «Otro».",
  errorCount: (min, max) =>
    min !== undefined && max !== undefined
      ? min === max
        ? `Elige ${min}.`
        : `Elige entre ${min} y ${max}.`
      : min !== undefined
        ? `Elige al menos ${min}.`
        : max !== undefined
          ? `Elige hasta ${max}.`
          : "Revisa cuántas elegiste.",
  errorIncomplete: "Completa todo lo que pide esta pregunta.",
  errorSum: (total) => `Lo que repartes tiene que sumar ${total}.`,
  errorSize: (maxSizeMb) => `Cada archivo puede pesar hasta ${maxSizeMb} MB.`,

  reviewTitle: "Revisa tus respuestas",
  reviewDescription: "Todavía puedes cambiarlas. Cuando estén bien, envíalas.",
  edit: "Editar",
  editSection: (section) => `Editar ${section}`,
  noAnswer: "Sin respuesta",
  accepted: "Aceptado",
  submitErrorTitle: "No se pudieron enviar tus respuestas",
  submitErrorDescription: "Tus respuestas no se perdieron. Vuelve a intentarlo en un momento.",

  statusSubmittedTitle: "Recibimos tus respuestas",
  statusSubmittedDescription: "Gracias por tomarte el tiempo. Ya puedes cerrar esta página.",
  statusClosedTitle: "Este cuestionario ya cerró",
  statusClosedDescription: "El plazo para responder terminó.",
  statusNotOpenTitle: "Este cuestionario todavía no abrió",
  statusNotOpenDescription: "Vuelve cuando empiece el plazo para responder.",
  statusAlreadyAnsweredTitle: "Ya respondiste este cuestionario",
  statusAlreadyAnsweredDescription: "Se admite una sola respuesta por persona.",
  statusNotFoundTitle: "No encontramos este cuestionario",
  statusNotFoundDescription: "Revisa que el enlace esté completo.",
  statusExpiredTitle: "Este enlace venció",
  statusExpiredDescription: "Pide un enlace nuevo para responder."
};
