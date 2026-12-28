// El modelo de un cuestionario: qué es, qué se responde y qué devuelve el evaluador.
//
// Todo lo de este archivo es JSON puro: un cuestionario se guarda, viaja por una API y lo valida
// un backend en otro lenguaje con los mismos nombres. Por eso no hay funciones, fechas ni clases
// acá adentro, y por eso cada tipo de pregunta trae sólo sus campos.

/** La versión del esquema que entiende este paquete. Ver `migrateQuestionnaire`. */
export const KAPI_FORM_SCHEMA_VERSION = 1;

/** El id reservado de la opción «Otro», la que escribe la persona. */
export const KAPI_FORM_OTHER_ID = "other";

/** Largo máximo de un texto corto y del texto de «Otro», en puntos de código Unicode. */
export const KAPI_FORM_MAX_SHORT_TEXT = 500;

/** Largo máximo de un texto largo, en puntos de código Unicode. */
export const KAPI_FORM_MAX_LONG_TEXT = 5000;

/** Cuántas preguntas puede tener un cuestionario, contando los bloques informativos. */
export const KAPI_FORM_MAX_QUESTIONS = 300;

/**
 * Un texto que ve la persona: simple, o un mapa por idioma (`{ es: "Nombre", en: "Name" }`).
 * `resolveText` elige el que corresponde.
 */
export type KapiFormText = string | { [locale: string]: string };

/** La imagen de una opción. `alt` es obligatorio: la opción tiene que poder leerse sin verla. */
export type KapiFormOptionImage = {
  /** Dónde está la imagen. La sirve la app. */
  src: string;
  /** El texto alternativo. */
  alt: KapiFormText;
};

/** Una opción de una pregunta, una fila de una matriz o un ítem a repartir u ordenar. */
export type KapiFormOption = {
  /** Identificador permanente: es lo que se guarda en la respuesta. */
  id: string;
  /** El texto que se muestra. */
  label: KapiFormText;
  /** Una imagen que acompaña al texto. */
  image?: KapiFormOptionImage | undefined;
  /** Con `true`, la opción conserva su lugar cuando las opciones se mezclan. */
  fixed?: boolean | undefined;
};

/** Cómo compara una condición la respuesta con su valor. */
export type KapiFormOperator = "is" | "is_not" | "contains" | "gte" | "lte" | "answered";

/** Una condición: mira la respuesta de UNA pregunta anterior. */
export type KapiFormCondition = {
  /** El id de la pregunta que mira. Tiene que estar antes en el cuestionario. */
  question: string;
  /** La comparación. */
  operator: KapiFormOperator;
  /**
   * Contra qué se compara. Siempre texto: el id de una opción, `"yes"` o `"no"`, un número con
   * punto (`"7.5"`), una fecha `AAAA-MM-DD`. No va con `answered`.
   */
  value?: string | undefined;
};

/** Una regla de visibilidad: cuándo se muestra una sección o una pregunta. */
export type KapiFormRule = {
  /** `all`: se cumplen todas las condiciones. `any`: alcanza con una. */
  combine: "all" | "any";
  /** Las condiciones. Una regla sin condiciones se cumple siempre. */
  conditions: KapiFormCondition[];
};

/** Un rango de números enteros con un texto en cada extremo. */
export type KapiFormScale = {
  /** El valor más bajo. Entre 0 y 10. */
  from: number;
  /** El valor más alto. Entre 0 y 10, mayor que `from`. */
  to: number;
  /** El texto del extremo bajo. */
  fromLabel?: KapiFormText | undefined;
  /** El texto del extremo alto. */
  toLabel?: KapiFormText | undefined;
};

/** Las escalas con nombre. `semantic` (diferencial semántico) no fija el rango: lo pone quien la arma. */
export type KapiFormScalePreset = "nps" | "likert5" | "likert7" | "semantic";

/** El rango que le corresponde a cada escala con nombre que lo fija. */
export const KAPI_FORM_SCALE_PRESETS: Record<
  Exclude<KapiFormScalePreset, "semantic">,
  { from: number; to: number }
> = {
  nps: { from: 0, to: 10 },
  likert5: { from: 1, to: 5 },
  likert7: { from: 1, to: 7 }
};

/** Lo que comparte toda pregunta, sea del tipo que sea. */
export type KapiFormQuestionBase = {
  /** Identificador permanente: es la clave de la respuesta y lo que nombran las reglas. */
  id: string;
  /** La pregunta. Acepta plantillas `{{id}}` (ver `pipeText`). */
  title: KapiFormText;
  /** Una aclaración debajo de la pregunta. */
  help?: KapiFormText | undefined;
  /** Con `true`, la pregunta exige respuesta mientras esté visible. */
  required?: boolean | undefined;
  /** Cuándo se muestra. Sin regla, siempre. */
  visibleIf?: KapiFormRule | undefined;
};

/** Texto de una línea, hasta 500 caracteres. Responde con `text`. */
export type KapiFormShortTextQuestion = KapiFormQuestionBase & {
  type: "short_text";
};

/** Texto de varias líneas, hasta 5000 caracteres. Responde con `text`. */
export type KapiFormLongTextQuestion = KapiFormQuestionBase & {
  type: "long_text";
};

/** Un número, con decimales. Responde con `number`. */
export type KapiFormNumberQuestion = KapiFormQuestionBase & {
  type: "number";
  /** El valor mínimo admitido. */
  min?: number | undefined;
  /** El valor máximo admitido. */
  max?: number | undefined;
};

/** Una fecha. Responde con `date`, como `AAAA-MM-DD`. */
export type KapiFormDateQuestion = KapiFormQuestionBase & {
  type: "date";
  /** La primera fecha admitida, `AAAA-MM-DD`. */
  min?: string | undefined;
  /** La última fecha admitida, `AAAA-MM-DD`. */
  max?: string | undefined;
};

/** Sí o no. Responde con `yesNo`. */
export type KapiFormYesNoQuestion = KapiFormQuestionBase & {
  type: "yes_no";
};

/** Una opción entre varias. Responde con `option`, y con `other` si eligió «Otro». */
export type KapiFormSingleChoiceQuestion = KapiFormQuestionBase & {
  type: "single_choice";
  /** Las opciones. */
  options: KapiFormOption[];
  /** Agrega la opción «Otro», con un texto para escribir. Su id es `other`. */
  other?: boolean | undefined;
  /** Cómo se llama esa opción. */
  otherLabel?: KapiFormText | undefined;
  /** Botones a la vista o una lista desplegable. Sin valor, botones. */
  presentation?: "buttons" | "dropdown" | undefined;
  /** Muestra las opciones en un orden distinto para cada persona (ver `shuffleItems`). */
  shuffleOptions?: boolean | undefined;
};

/** Varias opciones a la vez. Responde con `options`, y con `other` si marcó «Otro». */
export type KapiFormMultipleChoiceQuestion = KapiFormQuestionBase & {
  type: "multiple_choice";
  /** Las opciones. */
  options: KapiFormOption[];
  /** Agrega la opción «Otro», con un texto para escribir. Su id es `other`. */
  other?: boolean | undefined;
  /** Cómo se llama esa opción. */
  otherLabel?: KapiFormText | undefined;
  /** Cuántas hay que marcar como mínimo, si se responde. */
  min?: number | undefined;
  /** Cuántas se pueden marcar como máximo. */
  max?: number | undefined;
  /** Muestra las opciones en un orden distinto para cada persona (ver `shuffleItems`). */
  shuffleOptions?: boolean | undefined;
};

/** Un valor entero de un rango. Responde con `number`. */
export type KapiFormScaleQuestion = KapiFormQuestionBase &
  KapiFormScale & {
    type: "scale";
    /** La escala con nombre que representa. Decide cómo se dibuja; el rango lo dan `from` y `to`. */
    preset?: KapiFormScalePreset | undefined;
  };

/** Una tabla: la misma pregunta para cada fila. Responde con `rows`. */
export type KapiFormMatrixQuestion = KapiFormQuestionBase & {
  type: "matrix";
  /** Las filas: lo que se evalúa. */
  rows: KapiFormOption[];
  /** Las columnas, cuando son opciones. Va esto o `scale`, nunca las dos. */
  options?: KapiFormOption[] | undefined;
  /** Las columnas, cuando son una escala. Va esto u `options`, nunca las dos. */
  scale?: KapiFormScale | undefined;
  /** Con `true`, cada fila admite varias opciones a la vez. Sólo con `options`. */
  multiple?: boolean | undefined;
};

/** Ordenar opciones de la primera a la última. Responde con `order`. */
export type KapiFormRankingQuestion = KapiFormQuestionBase & {
  type: "ranking";
  /** Las opciones a ordenar. */
  options: KapiFormOption[];
  /** Cuántas se ordenan («las tres primeras»). Sin valor, todas. */
  max?: number | undefined;
};

/** Repartir un total entre opciones. Responde con `amounts`. */
export type KapiFormConstantSumQuestion = KapiFormQuestionBase & {
  type: "constant_sum";
  /** Entre qué se reparte. */
  options: KapiFormOption[];
  /** Cuánto tienen que sumar los montos. */
  total: number;
};

/** Adjuntar archivos. La subida la hace la app; la respuesta guarda `files`, sólo sus datos. */
export type KapiFormFileQuestion = KapiFormQuestionBase & {
  type: "file";
  /**
   * Cuántos archivos se pueden adjuntar.
   * @default 1
   */
  maxFiles?: number | undefined;
  /** Qué se acepta, como en `<input accept>` (`".pdf"`, `"image/*"`). Es una pista para la app: el evaluador no lo revisa. */
  accept?: string[] | undefined;
  /** El tamaño máximo de cada archivo, en MiB (1 MiB = 1 048 576 bytes). */
  maxSizeMb?: number | undefined;
};

/** Un consentimiento: un texto y una casilla. Responde con `accepted`; obligatoria significa «hay que aceptarlo». */
export type KapiFormConsentQuestion = KapiFormQuestionBase & {
  type: "consent";
  /** Lo que la persona acepta. */
  statement: KapiFormText;
};

/** Un bloque informativo: se lee y no se responde. No cuenta en la numeración. */
export type KapiFormInfoBlock = Omit<KapiFormQuestionBase, "required"> & {
  type: "info";
  /** Un bloque informativo nunca es obligatorio. */
  required?: never;
};

/** Una pregunta. Unión discriminada por `type`: cada tipo trae sólo sus campos. */
export type KapiFormQuestion =
  | KapiFormShortTextQuestion
  | KapiFormLongTextQuestion
  | KapiFormNumberQuestion
  | KapiFormDateQuestion
  | KapiFormYesNoQuestion
  | KapiFormSingleChoiceQuestion
  | KapiFormMultipleChoiceQuestion
  | KapiFormScaleQuestion
  | KapiFormMatrixQuestion
  | KapiFormRankingQuestion
  | KapiFormConstantSumQuestion
  | KapiFormFileQuestion
  | KapiFormConsentQuestion
  | KapiFormInfoBlock;

/** El nombre de un tipo de pregunta. */
export type KapiFormQuestionType = KapiFormQuestion["type"];

/** Todos los tipos de pregunta, en el orden en que se ofrecen. */
export const KAPI_FORM_QUESTION_TYPES: readonly KapiFormQuestionType[] = [
  "short_text",
  "long_text",
  "number",
  "date",
  "yes_no",
  "single_choice",
  "multiple_choice",
  "scale",
  "matrix",
  "ranking",
  "constant_sum",
  "file",
  "consent",
  "info"
];

/**
 * Qué comparaciones tienen sentido contra una pregunta de cada tipo. `validateQuestionnaire`
 * rechaza las demás, y un editor de reglas ofrece sólo estas.
 */
export const KAPI_FORM_OPERATORS_BY_TYPE: Record<KapiFormQuestionType, readonly KapiFormOperator[]> = {
  short_text: ["is", "is_not", "contains", "answered"],
  long_text: ["is", "is_not", "contains", "answered"],
  number: ["is", "is_not", "gte", "lte", "answered"],
  scale: ["is", "is_not", "gte", "lte", "answered"],
  date: ["is", "is_not", "gte", "lte", "answered"],
  yes_no: ["is", "is_not", "answered"],
  single_choice: ["is", "is_not", "answered"],
  multiple_choice: ["contains", "answered"],
  matrix: ["answered"],
  ranking: ["answered"],
  constant_sum: ["answered"],
  file: ["answered"],
  consent: ["answered"],
  info: []
};

/** Qué une a los elementos de una sección repetida con los de otra que la contiene. */
export type KapiFormRepeatWithin = {
  /** El id de la sección repetida que la contiene: la de justo antes, u otra que ya va dentro de ella. */
  section: string;
  /** El dato del elemento (`context`) que trae el id del elemento que lo contiene. */
  key: string;
};

/** Repetir una sección por cada elemento de una lista que da la app. */
export type KapiFormRepeat = {
  /** El nombre de la lista, tal como la app la pasa en `KapiFormLists`. */
  list: string;
  /**
   * La pone dentro de otra sección repetida: después de cada elemento de aquella van los de esta que
   * le corresponden. Sin esto, van todos juntos en el lugar de la sección.
   */
  within?: KapiFormRepeatWithin | undefined;
  /** Ofrece saltear un elemento («no aplica»). */
  allowNotApplicable?: boolean | undefined;
  /** Cómo se llama esa salida. */
  notApplicableLabel?: KapiFormText | undefined;
};

/** Una sección: un paso del cuestionario. */
export type KapiFormSection = {
  /** Identificador permanente. */
  id: string;
  /** El título. Dentro de una sección repetida acepta `{{element.label}}`. */
  title: KapiFormText;
  /** Un texto debajo del título. */
  description?: KapiFormText | undefined;
  /** Cuándo se muestra. Sin regla, siempre. */
  visibleIf?: KapiFormRule | undefined;
  /** Si está, la sección se responde una vez por cada elemento de esa lista. */
  repeatFor?: KapiFormRepeat | undefined;
  /** Muestra las preguntas en un orden distinto para cada persona (ver `shuffleItems`). */
  shuffleQuestions?: boolean | undefined;
  /** Las preguntas, en orden. */
  questions: KapiFormQuestion[];
};

/** Un cuestionario completo. */
export type KapiQuestionnaire = {
  /** La versión del esquema. Hoy, siempre 1. */
  schemaVersion: 1;
  /** Un identificador que le pone la app. El evaluador no lo usa. */
  id?: string | undefined;
  /** El título. */
  title: KapiFormText;
  /** Un texto de presentación. */
  description?: KapiFormText | undefined;
  /** Las secciones, en orden. */
  sections: KapiFormSection[];
  /**
   * Las secciones NO se mezclan nunca: una regla lee respuestas de secciones anteriores, y si el
   * orden cambiara de una persona a otra, «anterior» dejaría de significar algo. El campo existe
   * sólo para que escribirlo sea un error de tipos.
   */
  shuffleSections?: never;
};

/** La respuesta a una fila de una matriz: una opción, un número de la escala o varias opciones. */
export type KapiFormCell = {
  /** El id de la opción elegida. */
  option?: string | undefined;
  /** El valor de la escala. */
  number?: number | undefined;
  /** Los ids de las opciones marcadas, cuando la matriz es `multiple`. */
  options?: string[] | undefined;
};

/** Los datos de un archivo ya subido. El contenido no viaja en la respuesta: lo guarda la app. */
export type KapiFormFile = {
  /** El identificador que le dio la app al subirlo. */
  id: string;
  /** El nombre que ve la persona. */
  name: string;
  /** El tamaño en bytes. Sin él no se puede revisar `maxSizeMb`. */
  size?: number | undefined;
};

/** La respuesta a una pregunta. Se usa sólo el campo de su tipo. */
export type KapiFormValue = {
  /** `short_text` y `long_text`. */
  text?: string | undefined;
  /** `number` y `scale`. */
  number?: number | undefined;
  /** `date`, como `AAAA-MM-DD`. */
  date?: string | undefined;
  /** `yes_no`. */
  yesNo?: boolean | undefined;
  /** `single_choice`: el id de la opción. */
  option?: string | undefined;
  /** `multiple_choice`: los ids de las opciones. */
  options?: string[] | undefined;
  /** El texto de «Otro», en `single_choice` y `multiple_choice`. */
  other?: string | undefined;
  /** `matrix`: por id de fila. */
  rows?: Record<string, KapiFormCell> | undefined;
  /** `ranking`: los ids de las opciones, de la primera a la última. */
  order?: string[] | undefined;
  /** `constant_sum`: el monto de cada opción, por id. */
  amounts?: Record<string, number> | undefined;
  /** `file`: los archivos adjuntos. */
  files?: KapiFormFile[] | undefined;
  /** `consent`: si aceptó. */
  accepted?: boolean | undefined;
};

/** Lo respondido sobre un elemento de una sección repetida. */
export type KapiFormRepeatedAnswers = {
  /** La persona eligió saltear este elemento. */
  notApplicable?: boolean | undefined;
  /** Las respuestas, por id de pregunta. */
  answers?: Record<string, KapiFormValue> | undefined;
};

/** Todo lo que respondió una persona. */
export type KapiFormAnswers = {
  /** Las respuestas de las secciones que no se repiten, por id de pregunta. */
  answers: Record<string, KapiFormValue>;
  /** Las de las secciones repetidas: por id de sección y, adentro, por id de elemento. */
  repeated?: Record<string, Record<string, KapiFormRepeatedAnswers>> | undefined;
};

/** Un elemento de una lista de la app: aquello por lo que se repite una sección. */
export type KapiFormListElement = {
  /** Identificador del elemento. */
  id: string;
  /** El texto que ve la persona. */
  label: string;
  /**
   * Datos del elemento que la app quiere conservar junto a las respuestas. El evaluador sólo mira el
   * que nombra `repeatFor.within.key`.
   */
  context?: Record<string, string> | undefined;
};

/** Las listas que da la app, por nombre. */
export type KapiFormLists = Record<string, KapiFormListElement[]>;

/** Por qué una respuesta no sirve. Son textos estables: los comparte cualquier backend. */
export type KapiFormErrorCode =
  "required" | "format" | "too_long" | "range" | "option" | "other" | "count" | "incomplete" | "sum" | "size";

/** Todos los códigos de error, para armar los textos de cada uno. */
export const KAPI_FORM_ERROR_CODES: readonly KapiFormErrorCode[] = [
  "required",
  "format",
  "too_long",
  "range",
  "option",
  "other",
  "count",
  "incomplete",
  "sum",
  "size"
];

/** Los números del error, para completar su texto: `{ max: 500 }`, `{ min: 1, max: 5 }`, `{ total: 100 }`. */
export type KapiFormErrorParams = Record<string, string | number>;

/** Una sección tal como la ve una persona: una vez, o una vez por elemento. */
export type KapiFormVisibleItem = {
  /** El id de la sección. */
  sectionId: string;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
  /** La persona salteó este elemento: no tiene preguntas visibles. */
  notApplicable: boolean;
  /** Las preguntas visibles, en el orden del cuestionario, bloques informativos incluidos. */
  questionIds: string[];
};

/** Algo para corregir en una respuesta. */
export type KapiFormError = {
  /** El id de la sección. */
  sectionId: string;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
  /** El id de la pregunta. */
  questionId: string;
  /** Qué está mal. */
  code: KapiFormErrorCode;
  /** Los números de ese error, cuando los tiene. */
  params?: KapiFormErrorParams | undefined;
};

/** El resultado de evaluar lo que respondió una persona. */
export type KapiFormEvaluation = {
  /** Lo que se muestra, en orden. */
  visible: KapiFormVisibleItem[];
  /** Lo que hay que corregir, en orden. */
  errors: KapiFormError[];
  /** Sólo lo visible y válido, normalizado: lo que se guarda. */
  cleaned: KapiFormAnswers;
  /**
   * El número de cada pregunta visible, desde 1, por la clave de `formItemKey`. Los bloques
   * informativos no llevan número, y lo oculto no deja huecos.
   */
  numbering: Record<string, number>;
};

/** El resultado de revisar UNA respuesta: sirve, no hay respuesta, o está mal. */
export type KapiFormAnswerCheck =
  | { status: "valid"; value: KapiFormValue }
  | { status: "empty" }
  | { status: "invalid"; code: KapiFormErrorCode; params?: KapiFormErrorParams | undefined };

/** El avance de una sección, o de un elemento de una sección repetida. */
export type KapiFormSectionProgress = {
  /** El id de la sección. */
  sectionId: string;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
  /** La persona salteó este elemento. */
  notApplicable: boolean;
  /** Cuántas preguntas visibles tienen una respuesta válida. */
  answered: number;
  /** Cuántas preguntas visibles se pueden responder. */
  answerable: number;
};

/** El avance de todo el cuestionario. */
export type KapiFormProgress = {
  /** Cuántas preguntas visibles tienen una respuesta válida. */
  answered: number;
  /** Cuántas preguntas visibles se pueden responder. */
  answerable: number;
  /** El detalle por sección visible. */
  sections: KapiFormSectionProgress[];
};

/** Cómo se recorre el cuestionario: una sección por pantalla, o una pregunta por pantalla. */
export type KapiFormMode = "section" | "question";

/** Un paso del recorrido. */
export type KapiFormStep = {
  /** El id de la sección. */
  sectionId: string;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
  /** El paso es un elemento salteado: no tiene preguntas, pero la persona puede volver atrás la decisión. */
  notApplicable: boolean;
  /** Las preguntas del paso: todas las visibles de la sección, o una sola. */
  questionIds: string[];
};

/** Una regla rota en la estructura de un cuestionario. */
export type KapiFormSchemaIssue = {
  /** Dónde está: `sections[0].questions[1].title`. */
  path: string;
  /** Qué regla rompe. Texto estable. */
  code: KapiFormSchemaIssueCode;
};

/** Las reglas de estructura que revisa `validateQuestionnaire`. */
export type KapiFormSchemaIssueCode =
  | "unsupported_version"
  | "invalid_id"
  | "duplicate_id"
  | "reserved_id"
  | "invalid_list_name"
  | "invalid_within"
  | "missing_title"
  | "missing_label"
  | "missing_statement"
  | "missing_image_src"
  | "missing_image_alt"
  | "no_questions"
  | "no_answerable_question"
  | "too_many_questions"
  | "unknown_type"
  | "min_above_max"
  | "too_few_options"
  | "invalid_count"
  | "invalid_scale"
  | "invalid_date"
  | "invalid_total"
  | "invalid_limit"
  | "no_rows"
  | "scale_and_options"
  | "multiple_needs_options"
  | "invalid_combine"
  | "no_conditions"
  | "unknown_question"
  | "other_repeated_section"
  | "invalid_operator"
  | "invalid_value"
  | "pipe_forward"
  | "shuffle_breaks_order"
  | "not_an_object"
  | "unknown_pipe"
  | "element_outside_repeated"
  | "shuffle_sections";
