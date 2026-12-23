// Los textos de los resultados. Español neutro, con tuteo. Un texto con números es una función.

/** Los textos de `KapiQuestionnaireResults` y `KapiQuestionResult`. */
export type KapiQuestionnaireResultsLabels = {
  /** Nombre del bloque de participación. */
  participation: string;
  /** Rótulo de cuántas personas recibieron el cuestionario. */
  invited: string;
  /** Rótulo de cuántas personas respondieron. */
  responded: string;
  /** Rótulo de cuántas respuestas hay. */
  answers: string;
  /** Cuántas respuestas entran en los resultados y cuántas todavía no. */
  includedAndPending: (included: number, pending: number) => string;
  /** Desde cuántas respuestas se muestra un detalle. */
  minimum: (minimum: number) => string;

  /** La opción de un filtro que no filtra. */
  allValues: string;
  /** Lo que anuncia un lector de pantalla mientras llegan los resultados de un filtro. */
  loading: string;

  /** Nombre de la serie con todas las respuestas. */
  total: string;
  /** Nombre de la serie del filtro, cuando no se sabe qué valores se eligieron. */
  cut: string;
  /** Une un texto con su lado: «Promedio · Total». */
  sideOf: (text: string, side: string) => string;

  /** Marca de una sección que se responde una vez por elemento. */
  repeated: string;
  /** Cuántas respuestas tuvo una sección, una pregunta o una fila. */
  answersCount: (count: number) => string;
  /** Cuántas personas marcaron que una sección no les corresponde. */
  notApplicableCount: (count: number) => string;
  /** Marca de una pregunta que sólo existe en versiones anteriores del cuestionario. */
  previousVersionsOnly: string;

  /** Un porcentaje, tal como llega, con su cantidad. */
  percentageWithCount: (percentageText: string, count: number) => string;
  /** Lo que se escribe cuando un lado no trae un valor que el otro sí: ahí nadie lo eligió. */
  noValue: string;
  /** Rótulo del promedio. */
  average: string;
  /** Rótulo del valor más bajo. */
  lowest: string;
  /** Rótulo del valor más alto. */
  highest: string;
  /** Encabezado de las filas de una matriz con muchas columnas. */
  matrixRow: string;
  /** Encabezado de las opciones de un orden. */
  rankingOption: string;
  /** Encabezado de la posición promedio en un orden. */
  rankingAverage: string;
  /** Encabezado de cuántas veces la opción quedó en primer lugar. */
  rankingFirst: string;

  /** Título de lo que se escribió en «Otro». */
  otherTexts: string;
  /** Cuántos textos hay a la vista y cuántos en total. */
  textsShown: (shown: number, total: number) => string;
  /** Cuántos valores distintos de un número o una fecha hay a la vista y cuántos en total. */
  valuesShown: (shown: number, total: number) => string;
  /** Botón que muestra más textos o valores. */
  showMore: string;
  /** Botón que vuelve a la lista corta. */
  showLess: string;
  /** Nombre accesible de esos botones: el texto del botón y de qué pregunta es. */
  textsAction: (action: string, question: string) => string;
};

const number = new Intl.NumberFormat("es");
const counted = (count: number, one: string, many: string): string =>
  `${number.format(count)} ${count === 1 ? one : many}`;

export const DEFAULT_QUESTIONNAIRE_RESULTS_LABELS: KapiQuestionnaireResultsLabels = {
  participation: "Participación",
  invited: "Personas invitadas",
  responded: "Respondieron",
  answers: "Respuestas",
  includedAndPending: (included, pending) =>
    pending > 0
      ? `${counted(included, "incluida", "incluidas")} · ${counted(pending, "pendiente", "pendientes")}`
      : counted(included, "incluida", "incluidas"),
  minimum: (minimum) =>
    `El detalle de una pregunta se muestra a partir de ${counted(minimum, "respuesta", "respuestas")}.`,

  allValues: "Todas las respuestas",
  loading: "Actualizando los resultados…",

  total: "Total",
  cut: "Con filtro",
  sideOf: (text, side) => `${text} · ${side}`,

  repeated: "Se responde más de una vez",
  answersCount: (count) => counted(count, "respuesta", "respuestas"),
  notApplicableCount: (count) => `${number.format(count)} no corresponde`,
  previousVersionsOnly: "Sólo en versiones anteriores",

  percentageWithCount: (percentageText, count) => `${percentageText} (${number.format(count)})`,
  noValue: "Sin respuestas",
  average: "Promedio",
  lowest: "Mínimo",
  highest: "Máximo",
  matrixRow: "Fila",
  rankingOption: "Opción",
  rankingAverage: "Posición promedio",
  rankingFirst: "Veces en primer lugar",

  otherTexts: "Lo que escribieron en «Otro»",
  textsShown: (shown, total) => `${number.format(shown)} de ${counted(total, "respuesta", "respuestas")}`,
  valuesShown: (shown, total) => `${number.format(shown)} de ${counted(total, "valor", "valores")}`,
  showMore: "Mostrar más",
  showLess: "Mostrar menos",
  textsAction: (action, question) => `${action}: ${question}`
};
