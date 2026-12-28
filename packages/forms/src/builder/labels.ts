// Los textos del armador. Español neutro, con tuteo. Un texto con números o nombres es una función.
import { withLabels } from "@kapiuara/ui";
import type { KapiLabelsOverride } from "@kapiuara/ui";
import type { KapiFormOperator, KapiFormQuestionType, KapiFormSchemaIssueCode } from "../model";
import type { KapiBuilderConditionTrouble } from "./conditionLogic";

/** Un tipo de pregunta: su nombre y para qué sirve. */
export type KapiBuilderTypeLabel = { name: string; description: string };

/** Los textos de `KapiQuestionnaireBuilder`. */
export type KapiQuestionnaireBuilderLabels = {
  /** Nombre del armador para un lector de pantalla. */
  region: string;
  /** Nombre de la barra de acciones. */
  toolbar: string;
  /** Botón que deshace el último cambio. */
  undo: string;
  /** Botón que rehace lo deshecho. */
  redo: string;
  /** Aviso después de deshacer. */
  undone: string;
  /** Aviso después de rehacer. */
  redone: string;
  /** Botón que abre la vista previa. */
  preview: string;
  /** Botón que pliega todas las secciones. */
  foldAll: string;
  /** Botón que despliega todas las secciones. */
  unfoldAll: string;
  /** Rótulo del idioma en que se escriben los textos. */
  language: string;
  /** Marca de un cuestionario que no se puede cambiar. */
  readOnly: string;

  /** Título del índice. */
  index: string;
  /** Botón que abre el índice donde no entra al lado. */
  openIndex: string;
  /** Buscador del índice. */
  searchIndex: string;
  /** Ninguna pregunta coincide con lo buscado. */
  noMatches: string;
  /** Cuántas cosas hay que corregir. */
  toFix: (count: number) => string;
  /** Botón que lleva a los errores de la app, de a uno. */
  goToErrors: (count: number) => string;
  /** Aviso de un error que llegó mientras se escribía, con el lugar donde está. */
  errorIn: (place: string, message: string) => string;
  /** Lo que se ve cuando no falta nada. */
  nothingToFix: string;

  /** El título del cuestionario. */
  questionnaireTitle: string;
  /** El texto de presentación. */
  questionnaireDescription: string;

  /** El nombre de una sección, con su posición. */
  sectionName: (position: number, title: string) => string;
  /** El nombre de una pregunta. Sin número, un bloque informativo. */
  questionName: (number: number | null, title: string) => string;
  /** Lo que se ve en lugar de un título sin escribir. */
  untitled: string;
  /** Cuántas preguntas tiene una sección. */
  questionCount: (count: number) => string;
  /** Marca de una pregunta obligatoria, y el interruptor que la hace obligatoria. */
  required: string;
  /** Marca de lo que se muestra según una condición. */
  conditional: string;
  /** Marca de una sección que se repite. */
  repeated: string;

  /** Botón con el resto de las acciones de una pregunta o una sección. */
  more: string;
  /** Nombre accesible de una acción, con aquello sobre lo que actúa. */
  actionOn: (action: string, name: string) => string;
  /** Mueve un lugar hacia arriba. */
  moveUp: string;
  /** Mueve un lugar hacia abajo. */
  moveDown: string;
  /** Duplica. */
  duplicate: string;
  /** Lleva una pregunta a otra sección. */
  takeToSection: string;
  /** Quita una pregunta, una sección, una opción o una condición. */
  remove: string;
  /** Abre las propiedades de una sección. */
  editSection: string;
  /** Lo mismo cuando no se puede cambiar. */
  viewSection: string;
  /** Cierra lo que se está editando. */
  close: string;
  /** Abre la vista previa en esa pregunta o sección. */
  previewHere: string;
  /** Agrega una pregunta. */
  addQuestion: string;
  /** Nombre del botón que inserta una pregunta entre otras dos. */
  insertAfter: (name: string) => string;
  /** Nombre del botón que inserta una pregunta antes de la primera. */
  insertFirst: (section: string) => string;
  /** Agrega una sección. */
  addSection: string;
  /** Agrega una sección debajo de esa. */
  addSectionBelow: string;

  /** Título del diálogo que elige el tipo de una pregunta nueva. */
  chooseType: string;
  /** Título del diálogo que elige la sección de destino. */
  chooseSection: string;
  /** Los tipos de pregunta. */
  types: Record<KapiFormQuestionType, KapiBuilderTypeLabel>;

  /** Pregunta de la confirmación al quitar. */
  removeTitle: (name: string) => string;
  /** Detalle de esa confirmación: las preguntas que se van con una sección y las condiciones que se quitan. */
  removeMessage: (questions: number, conditions: number) => string;
  /** Botón que cancela. */
  cancel: string;

  /** Aviso de una pregunta movida. */
  questionMoved: (number: number | null, section: string) => string;
  /** Aviso de una sección movida. */
  sectionMoved: (position: number, total: number) => string;
  /** Aviso de una opción, una fila o una condición movida. */
  itemMoved: (position: number, total: number) => string;
  /** Aviso de algo quitado, con las condiciones que se fueron. */
  removed: (name: string, conditions: number) => string;
  /** Aviso de un cuestionario que llegó al máximo de preguntas. */
  tooManyQuestions: string;

  /** Rótulo del tipo. */
  type: string;
  /** Rótulo del título de una pregunta. */
  title: string;
  /** Rótulo de la ayuda. */
  help: string;
  /** Rótulo del texto que se acepta en un consentimiento. */
  statement: string;
  /** Rótulo de un mínimo. */
  min: string;
  /** Rótulo de un máximo. */
  max: string;
  /** Rótulo de la primera fecha admitida. */
  minDate: string;
  /** Rótulo de la última fecha admitida. */
  maxDate: string;
  /** Rótulo de cuántas hay que marcar como mínimo. */
  minChoices: string;
  /** Rótulo de cuántas se pueden marcar como máximo. */
  maxChoices: string;
  /** Rótulo de cuántas se ordenan. */
  maxRanked: string;
  /** Lo que se lee sin ese número: se ordenan todas. */
  allRanked: string;
  /** Lo que se lee en un límite sin valor. */
  noLimit: string;
  /** Rótulo de la escala con nombre. */
  scalePreset: string;
  /** Los nombres de esas escalas; `none` es sin nombre. */
  scalePresets: Record<"none" | "nps" | "likert5" | "likert7" | "semantic", string>;
  /** El rango de una escala con nombre, que no se cambia. */
  scaleFixed: (from: number, to: number) => string;
  /** Rótulo del valor más bajo de una escala. */
  scaleFrom: string;
  /** Rótulo del valor más alto de una escala. */
  scaleTo: string;
  /** Rótulo del texto del extremo bajo. */
  scaleFromLabel: string;
  /** Rótulo del texto del extremo alto. */
  scaleToLabel: string;
  /** Rótulo de las columnas de una matriz. */
  columns: string;
  /** Rótulo de cómo son esas columnas. */
  columnsKind: string;
  /** Columnas que son opciones. */
  columnsOptions: string;
  /** Columnas que son una escala. */
  columnsScale: string;
  /** Interruptor: cada fila admite varias. */
  multiplePerRow: string;
  /** Interruptor: agrega «Otro». */
  other: string;
  /** El nombre de «Otro» entre los valores de una condición, si no tiene texto propio. */
  otherName: string;
  /** Rótulo del texto de «Otro». */
  otherLabel: string;
  /** Interruptor: la lista se despliega. */
  dropdown: string;
  /** Interruptor: mezcla las opciones. */
  shuffleOptions: string;
  /** Interruptor: mezcla las preguntas de una sección. */
  shuffleQuestions: string;
  /** Rótulo del total a repartir. */
  total: string;
  /** Rótulo de cuántos archivos. */
  maxFiles: string;
  /** Rótulo del tamaño máximo. */
  maxSizeMb: string;
  /** Rótulo de los formatos aceptados. */
  accept: string;
  /** Ayuda de los formatos. */
  acceptHelp: string;

  /** Rótulo de las opciones. */
  options: string;
  /** Rótulo de las filas de una matriz. */
  rows: string;
  /** El nombre de una opción por su posición. */
  optionName: (position: number) => string;
  /** El nombre de una fila por su posición. */
  rowName: (position: number) => string;
  /** El nombre de una columna por su posición. */
  columnName: (position: number) => string;
  /** Cómo se escribe una lista de opciones. */
  itemsHelp: string;
  /** Cómo se mueve una opción con el teclado. No se muestra en una pantalla angosta. */
  itemsKeysHelp: string;
  /** Botón que agrega una opción. */
  addOption: string;
  /** Botón que agrega una columna. */
  addColumn: string;
  /** Botón que agrega una fila. */
  addRow: string;
  /** Una opción que no se mezcla. */
  optionFixed: string;
  /** Agrega una imagen a una opción. */
  addImage: string;
  /** Quita la imagen de una opción. */
  removeImage: string;
  /** Rótulo de la dirección de la imagen. */
  imageSrc: string;
  /** Rótulo del texto alternativo de la imagen. */
  imageAlt: string;

  /** Casilla que agrega una regla. */
  conditions: string;
  /** Por qué no se puede agregar: no hay nada antes que mirar. */
  noConditionQuestions: string;
  /** Rótulo de cómo se combinan. */
  combine: string;
  /** Se tienen que cumplir todas. */
  combineAll: string;
  /** Alcanza con una. */
  combineAny: string;
  /** El nombre de una condición por su posición. */
  conditionName: (position: number) => string;
  /** Rótulo de la pregunta que mira. */
  conditionQuestion: string;
  /** Rótulo de la comparación. */
  conditionOperator: string;
  /** Rótulo del valor. */
  conditionValue: string;
  /** Las comparaciones. */
  operators: Record<KapiFormOperator, string>;
  /** «Sí», como valor. */
  yes: string;
  /** «No», como valor. */
  no: string;
  /** Botón que agrega una condición. */
  addCondition: string;
  /** Se llegó al máximo de condiciones. */
  maxConditions: (max: number) => string;
  /** Lo que se ve en una lista sin elegir. */
  choose: string;
  /** Qué le pasa a una condición que no sirve. */
  conditionProblems: Record<KapiBuilderConditionTrouble, string>;

  /** Rótulo del título de una sección. */
  sectionTitle: string;
  /** Rótulo del texto de una sección. */
  sectionDescription: string;
  /** Interruptor: la sección se repite. */
  repeat: string;
  /** Rótulo de la lista por la que se repite. */
  repeatList: string;
  /** Cómo nombrar al elemento en el título. */
  repeatHelp: string;
  /** Interruptor: va dentro de la sección repetida de antes. Recibe el nombre de la lista de aquella. */
  repeatWithin: (list: string) => string;
  /** Qué hace ese interruptor. */
  repeatWithinHelp: string;
  /** La opción que deja escribir el nombre de una lista que no está entre las conocidas. */
  customList: string;
  /** Rótulo de ese nombre. */
  customListName: string;
  /** Cómo tiene que ser: es también lo que se lee si no sirve. */
  customListHelp: string;
  /** Interruptor: se puede saltear un elemento. */
  allowNotApplicable: string;
  /** Rótulo del texto de esa salida. */
  notApplicableLabel: string;

  /** Título de la lista de lo que falta en lo que se está editando. */
  issuesTitle: string;
  /**
   * Qué hay que corregir. `position` es la de la opción, la fila o la condición, desde 1, y `field`,
   * la propiedad del modelo.
   */
  issue: (code: KapiFormSchemaIssueCode, detail: { field: string; position: number | null }) => string;

  /** Cuánto va escrito, cerca del máximo. */
  textLength: (length: number, max: number) => string;
  /** Un texto que se pasó del máximo. `language` es el idioma del texto largo, si no es el que se edita. */
  textTooLong: (length: number, max: number, language: string | null) => string;

  /** Título del estado sin secciones. */
  emptyTitle: string;
  /** Detalle de ese estado. */
  emptyDescription: string;
  /** Una sección sin preguntas. */
  emptySection: string;

  /** Título de la vista previa. */
  previewTitle: string;
  /** Aviso de que no se guarda nada. */
  previewNotice: string;
  /** Botón que vuelve a la edición. */
  backToEdit: string;
  /** Rótulo del paso en que empieza. */
  previewFrom: string;
  /** La opción que empieza por el principio. */
  previewFromStart: string;
  /** Botón que borra las respuestas y empieza de nuevo. */
  previewRestart: string;
  /** Aviso de que se respondió algo para llegar a un paso con condiciones. */
  previewAnswered: string;
  /** Aviso de que ese paso no se ve con ninguna respuesta. */
  previewUnreachable: string;
  /** Aviso de que todavía hay cosas por corregir. */
  previewIncomplete: string;
  /** No hay nada que recorrer. */
  previewEmpty: string;
  /** Se envió la prueba: título. */
  previewDoneTitle: string;
  /** Se envió la prueba: detalle. */
  previewDoneDescription: string;
  /** El nombre de un elemento de ejemplo de una lista sin elementos. */
  previewExample: (position: number) => string;
};

const counted = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

const ISSUES: Partial<Record<KapiFormSchemaIssueCode, string>> = {
  missing_title: "Escribe el título.",
  missing_statement: "Escribe el texto que se acepta.",
  no_questions: "Agrega al menos una pregunta.",
  no_answerable_question: "Agrega al menos una pregunta para responder.",
  too_many_questions: "Hay más preguntas de las que se admiten.",
  unknown_type: "Este tipo de pregunta no se conoce.",
  min_above_max: "El mínimo es mayor que el máximo.",
  too_few_options: "Agrega al menos dos opciones.",
  invalid_count: "La cantidad no puede ser esa: revisa cuántas opciones hay.",
  invalid_scale: "Revisa desde y hasta dónde va la escala.",
  invalid_date: "Revisa la fecha.",
  invalid_total: "El total tiene que ser mayor que cero.",
  invalid_limit: "El límite tiene que ser mayor que cero.",
  no_rows: "Agrega al menos una fila.",
  scale_and_options: "Las columnas son una escala u opciones, no las dos cosas.",
  multiple_needs_options: "Sólo se pueden elegir varias por fila si las columnas son opciones.",
  invalid_list_name: "Elige la lista por la que se repite.",
  invalid_within:
    "Tiene que ir justo después de la sección que la contiene, y esa sección tiene que repetirse.",
  pipe_forward: "Un texto cita una respuesta que se da después o en otra sección repetida.",
  unknown_pipe: "Un texto cita una pregunta que no existe.",
  element_outside_repeated: '"{{element.label}}" sólo sirve en una sección que se repite.',
  shuffle_breaks_order: "No se pueden mezclar: una pregunta depende de otra de esta sección."
};

export const DEFAULT_QUESTIONNAIRE_BUILDER_LABELS: KapiQuestionnaireBuilderLabels = {
  region: "Armador del cuestionario",
  toolbar: "Acciones del cuestionario",
  undo: "Deshacer",
  redo: "Rehacer",
  undone: "Se deshizo el último cambio.",
  redone: "Se rehizo el cambio.",
  preview: "Vista previa",
  foldAll: "Plegar todo",
  unfoldAll: "Desplegar todo",
  language: "Idioma de los textos",
  readOnly: "Solo lectura",

  index: "Índice",
  openIndex: "Índice",
  searchIndex: "Buscar una pregunta",
  noMatches: "Ninguna pregunta coincide.",
  toFix: (count) => `${count} por corregir`,
  goToErrors: (count) => (count === 1 ? "Ir al error" : `Ir a los errores (${count})`),
  errorIn: (place, message) => `${place}: ${message}`,
  nothingToFix: "Nada por corregir",

  questionnaireTitle: "Título del cuestionario",
  questionnaireDescription: "Presentación",

  sectionName: (position, title) => `Sección ${position}: ${title}`,
  questionName: (number, title) => (number === null ? title : `${number}. ${title}`),
  untitled: "Sin título",
  questionCount: (count) => counted(count, "pregunta", "preguntas"),
  required: "Obligatoria",
  conditional: "Según otra respuesta",
  repeated: "Se repite",

  more: "Más",
  actionOn: (action, name) => `${action}: ${name}`,
  moveUp: "Subir",
  moveDown: "Bajar",
  duplicate: "Duplicar",
  takeToSection: "Llevar a otra sección",
  remove: "Quitar",
  editSection: "Editar",
  viewSection: "Ver",
  close: "Listo",
  previewHere: "Probar desde aquí",
  addQuestion: "Agregar pregunta",
  insertAfter: (name) => `Agregar una pregunta después de: ${name}`,
  insertFirst: (section) => `Agregar una pregunta al principio de: ${section}`,
  addSection: "Agregar sección",
  addSectionBelow: "Agregar una sección debajo",

  chooseType: "¿Qué tipo de pregunta?",
  chooseSection: "¿A qué sección?",
  types: {
    short_text: { name: "Texto corto", description: "Una línea para escribir." },
    long_text: { name: "Texto largo", description: "Varias líneas para escribir." },
    number: { name: "Número", description: "Una cantidad, con o sin límites." },
    date: { name: "Fecha", description: "Un día del calendario." },
    yes_no: { name: "Sí o no", description: "Dos respuestas posibles." },
    single_choice: { name: "Opción única", description: "Se elige una de la lista." },
    multiple_choice: { name: "Opción múltiple", description: "Se eligen varias de la lista." },
    scale: { name: "Escala", description: "Un puntaje entre dos extremos." },
    matrix: { name: "Matriz", description: "La misma pregunta para varias filas." },
    ranking: { name: "Ordenar", description: "Se ponen las opciones en orden." },
    constant_sum: { name: "Repartir", description: "Se reparte un total entre las opciones." },
    file: { name: "Archivo", description: "Se adjunta uno o más archivos." },
    consent: { name: "Consentimiento", description: "Un texto y una casilla para aceptarlo." },
    info: { name: "Texto informativo", description: "Se lee y no se responde." }
  },

  removeTitle: (name) => `¿Quitar "${name}"?`,
  removeMessage: (questions, conditions) =>
    [
      questions > 0 &&
        `Se ${questions === 1 ? "quita" : "quitan"} también ${counted(questions, "pregunta", "preguntas")}.`,
      conditions > 0 &&
        `${counted(conditions, "condición mira", "condiciones miran")} esto y se ${conditions === 1 ? "quita" : "quitan"} también.`,
      "Puedes deshacerlo."
    ]
      .filter(Boolean)
      .join(" "),
  cancel: "Cancelar",

  questionMoved: (number, section) =>
    number === null ? `Movido. Ahora está en ${section}.` : `Movida. Ahora es la ${number}, en ${section}.`,
  sectionMoved: (position, total) => `Sección movida: ahora es la ${position} de ${total}.`,
  itemMoved: (position, total) => `Movida al lugar ${position} de ${total}.`,
  removed: (name, conditions) =>
    conditions === 0
      ? `Se quitó "${name}".`
      : `Se quitó "${name}" y ${counted(conditions, "condición que la miraba", "condiciones que la miraban")}.`,
  tooManyQuestions: "El cuestionario ya tiene el máximo de preguntas.",

  type: "Tipo",
  title: "Pregunta",
  help: "Ayuda",
  statement: "Lo que se acepta",
  min: "Mínimo",
  max: "Máximo",
  minDate: "Desde",
  maxDate: "Hasta",
  minChoices: "Marcar como mínimo",
  maxChoices: "Marcar como máximo",
  maxRanked: "Cuántas se ordenan",
  allRanked: "Todas",
  noLimit: "Sin límite",
  scalePreset: "Escala conocida",
  scalePresets: {
    none: "Ninguna",
    nps: "Recomendación (0 a 10)",
    likert5: "Acuerdo (1 a 5)",
    likert7: "Acuerdo (1 a 7)",
    semantic: "Entre dos opuestos"
  },
  scaleFixed: (from, to) => `Va del ${from} al ${to}.`,
  scaleFrom: "Desde",
  scaleTo: "Hasta",
  scaleFromLabel: "Texto del valor más bajo",
  scaleToLabel: "Texto del valor más alto",
  columns: "Columnas",
  columnsKind: "Las columnas son",
  columnsOptions: "Opciones",
  columnsScale: "Una escala",
  multiplePerRow: "Se pueden elegir varias por fila",
  other: 'Agregar "Otro"',
  otherName: "Otro",
  otherLabel: 'Texto de "Otro"',
  dropdown: "Mostrar en una lista desplegable",
  shuffleOptions: "Mezclar las opciones",
  shuffleQuestions: "Mezclar las preguntas",
  total: "Total a repartir",
  maxFiles: "Cuántos archivos",
  maxSizeMb: "Tamaño máximo de cada uno (MB)",
  accept: "Formatos",
  acceptHelp: "Por ejemplo .pdf o image/*. Sin ninguno, se acepta cualquiera.",

  options: "Opciones",
  rows: "Filas",
  optionName: (position) => `Opción ${position}`,
  rowName: (position) => `Fila ${position}`,
  columnName: (position) => `Columna ${position}`,
  itemsHelp: "Enter agrega otra. Si pegas varias líneas, se agregan todas.",
  itemsKeysHelp: "Alt y las flechas la mueven.",
  addOption: "Agregar opción",
  addColumn: "Agregar columna",
  addRow: "Agregar fila",
  optionFixed: "Dejar en su lugar al mezclar",
  addImage: "Agregar imagen",
  removeImage: "Quitar imagen",
  imageSrc: "Dirección de la imagen",
  imageAlt: "Qué se ve en la imagen",

  conditions: "Mostrar solo en algunos casos",
  noConditionQuestions: "No hay preguntas anteriores que se puedan mirar.",
  combine: "Se muestra si se cumplen",
  combineAll: "Todas",
  combineAny: "Alguna",
  conditionName: (position) => `Condición ${position}`,
  conditionQuestion: "Pregunta",
  conditionOperator: "Comparación",
  conditionValue: "Valor",
  operators: {
    is: "es",
    is_not: "no es",
    contains: "contiene",
    gte: "es como mínimo",
    lte: "es como máximo",
    answered: "tiene respuesta"
  },
  yes: "Sí",
  no: "No",
  addCondition: "Agregar condición",
  maxConditions: (max) => `Se admiten hasta ${counted(max, "condición", "condiciones")}.`,
  choose: "Elige",
  conditionProblems: {
    missing: "Esa pregunta ya no existe. Elige otra.",
    later: "Esa pregunta quedó después de esta. Elige una anterior o cambia el orden.",
    repeated: "Esa pregunta está en una sección que se repite: sólo se puede mirar desde ahí.",
    not_answerable: "Eso es un texto informativo y no se responde. Elige una pregunta.",
    operator: "Esa comparación no sirve para el tipo de la pregunta.",
    value: "Elige o escribe un valor posible.",
    malformed: "Esta condición no se entiende. Quítala y vuelve a agregarla."
  },

  sectionTitle: "Título de la sección",
  sectionDescription: "Texto de la sección",
  repeat: "Repetir por cada elemento de una lista",
  repeatList: "Lista",
  repeatHelp: "Escribe {{element.label}} en el título para nombrar cada elemento.",
  repeatWithin: (list) => `Dentro de cada elemento de "${list}"`,
  repeatWithinHelp: "Después de cada uno se preguntan los que le corresponden.",
  customList: "Otra lista",
  customListName: "Nombre de la lista",
  customListHelp: 'Va en minúsculas, sin espacios ni tildes: letras, números y "_", hasta 40.',
  allowNotApplicable: "Se puede saltear un elemento",
  notApplicableLabel: "Texto para saltearlo",

  issuesTitle: "Por corregir",
  issue: (code, { field, position }) => {
    if (code === "missing_label")
      return field === "rows"
        ? `Escribe el texto de la fila ${position}.`
        : `Escribe el texto de la opción ${position}.`;
    if (code === "missing_image_src" || code === "missing_image_alt")
      return `Completa la imagen de la opción ${position}.`;
    if (field === "visibleIf")
      return position === null ? "Revisa la condición." : `Revisa la condición ${position}.`;
    return ISSUES[code] ?? "Hay un dato que no se puede guardar así.";
  },

  textLength: (length, max) => `${length} de ${max} caracteres`,
  textTooLong: (length, max, language) =>
    `${language === null ? "Tiene" : `${language}: tiene`} ${counted(length, "carácter", "caracteres")} y el máximo es ${max}.`,

  emptyTitle: "Todavía no hay preguntas",
  emptyDescription: "Empieza con una sección: cada una es un paso para quien responde.",
  emptySection: "Esta sección no tiene preguntas.",

  previewTitle: "Vista previa",
  previewNotice: "Es una prueba: no se guarda nada.",
  backToEdit: "Volver a editar",
  previewFrom: "Empezar en",
  previewFromStart: "El principio",
  previewRestart: "Empezar de nuevo",
  previewAnswered: "Este paso depende de otras respuestas: se completaron las que hacían falta para verlo.",
  previewUnreachable:
    "Ese paso no se ve con ninguna respuesta: revisa sus condiciones. Se empezó por el principio.",
  previewIncomplete: "Todavía hay cosas por corregir: la prueba puede verse incompleta.",
  previewEmpty: "Agrega una pregunta para poder probarlo.",
  previewDoneTitle: "Terminó la prueba",
  previewDoneDescription: "Las respuestas de la prueba no se guardaron.",
  previewExample: (position) => `Ejemplo ${position}`
};

type LabelTable = "types" | "operators" | "scalePresets" | "conditionProblems";

/** Textos propios del armador: cada clave puede faltar, también dentro de una tabla. */
export type KapiQuestionnaireBuilderLabelsOverride = KapiLabelsOverride<
  Omit<KapiQuestionnaireBuilderLabels, LabelTable>
> & {
  /** Los tipos que cambian, y de cada uno, el nombre o la descripción. */
  types?: { [T in KapiFormQuestionType]?: KapiLabelsOverride<KapiBuilderTypeLabel> | undefined } | undefined;
} & {
  [K in Exclude<LabelTable, "types">]?: KapiLabelsOverride<KapiQuestionnaireBuilderLabels[K]> | undefined;
};

/** Los textos por defecto con los de la app encima. */
export const withBuilderLabels = (
  labels: KapiQuestionnaireBuilderLabelsOverride | undefined
): KapiQuestionnaireBuilderLabels => {
  const defaults = DEFAULT_QUESTIONNAIRE_BUILDER_LABELS;
  const { types, operators, scalePresets, conditionProblems, ...texts } = labels ?? {};
  const named = Object.entries(defaults.types).map(([type, label]) => [
    type,
    withLabels(label, types?.[type as KapiFormQuestionType])
  ]);
  return {
    ...withLabels<KapiQuestionnaireBuilderLabels>(defaults, texts),
    types: Object.fromEntries(named) as KapiQuestionnaireBuilderLabels["types"],
    operators: withLabels(defaults.operators, operators),
    scalePresets: withLabels(defaults.scalePresets, scalePresets),
    conditionProblems: withLabels(defaults.conditionProblems, conditionProblems)
  };
};
