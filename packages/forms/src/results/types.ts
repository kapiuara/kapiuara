// Los resultados de un cuestionario, ya calculados por el servidor. Es JSON puro: se puede guardar,
// mandar por la red y armar en un test. El paquete no calcula nada: los porcentajes y los promedios
// se muestran con el texto que llega (`percentageText`, `averageText`), nunca con el número.
//
// Cada tipo dice en su JSDoc de qué campo en español sale, para una API que los escriba así.

/**
 * Una opción con cuántas respuestas tuvo. También es un punto de una escala, o un valor de un número
 * o de una fecha. De `opciones[]` y `distribucion[]`.
 */
export type KapiResultOption = {
  /** Id estable: con él se emparejan el total y el corte. De `codigo`. */
  id: string;
  /** El texto a la vista. De `texto`. */
  label: string;
  /** Cuántas respuestas. De `cantidad`. */
  count: number;
  /** De 0 a 100: sólo da el largo de la barra. De `porcentaje`. */
  percentage: number;
  /** El porcentaje escrito, que se muestra tal como llega. De `porcentajeTexto`. */
  percentageText: string;
};

/** Respuestas escritas. De `textos` y `textosTotal`. */
export type KapiResultTexts = {
  /** Las que llegaron, en orden; pueden ser menos que `total`. De `textos`. */
  items: readonly string[];
  /** Cuántas hay en total. De `textosTotal`. */
  total: number;
};

/** Sí o no, opción única y opción múltiple. */
export type KapiOptionsResult = {
  kind: "options";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** De `opciones`. */
  options: readonly KapiResultOption[];
  /** Lo que se escribió en «Otro». De `textos` y `textosTotal`. */
  otherTexts?: KapiResultTexts | undefined;
};

/** Una escala: su promedio y cuántas respuestas tuvo cada punto. */
export type KapiScaleResult = {
  kind: "scale";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** El promedio escrito, que se muestra tal como llega. De `promedioTexto`. */
  averageText: string;
  /** El promedio como número. No se dibuja. De `promedio`. */
  average?: number | undefined;
  /** De `distribucion`. */
  distribution: readonly KapiResultOption[];
};

/** Un número: lo mismo que una escala, más sus extremos. */
export type KapiNumberResult = {
  kind: "number";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** El promedio escrito, que se muestra tal como llega. De `promedioTexto`. */
  averageText: string;
  /** El promedio como número. No se dibuja. De `promedio`. */
  average?: number | undefined;
  /** El valor más bajo. De `minimo`. */
  minimum: number;
  /** El valor más alto. De `maximo`. */
  maximum: number;
  /** De `distribucion`. */
  distribution: readonly KapiResultOption[];
};

/** Una fecha: cuántas respuestas tuvo cada una. */
export type KapiDateResult = {
  kind: "date";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** De `distribucion`. */
  distribution: readonly KapiResultOption[];
};

/** Una fila de una matriz. De `filas[]`. */
export type KapiMatrixResultRow = {
  /** Id estable: con él se emparejan el total y el corte. De `codigo`. */
  id: string;
  /** El texto a la vista. De `texto`. */
  label: string;
  /** Cuántas personas respondieron la fila. De `respuestas`. */
  answers: number;
  /** Las columnas, las mismas y en el mismo orden en cada fila. De `opciones`. */
  options: readonly KapiResultOption[];
  /** El promedio escrito, si las columnas son una escala. De `promedioTexto`. */
  averageText?: string | undefined;
  /** El promedio como número. No se dibuja. De `promedio`. */
  average?: number | undefined;
};

/** Una matriz: cada fila con el reparto de sus columnas. */
export type KapiMatrixResult = {
  kind: "matrix";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** De `filas`. */
  rows: readonly KapiMatrixResultRow[];
};

/** Un lugar de un orden. De `orden[]`. */
export type KapiRankingResultItem = {
  /** Id estable: con él se emparejan el total y el corte. De `codigo`. */
  id: string;
  /** El texto a la vista. De `texto`. */
  label: string;
  /** La posición promedio escrita, que se muestra tal como llega. De `promedioTexto`. */
  averageText: string;
  /** La posición promedio como número. No se dibuja. De `promedio`. */
  average?: number | undefined;
  /** Cuántas veces quedó en primer lugar. De `primera`. */
  first: number;
};

/** Un orden: la posición promedio de cada opción, en el orden en que llega. */
export type KapiRankingResult = {
  kind: "ranking";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** De `orden`. */
  items: readonly KapiRankingResultItem[];
};

/** Texto libre. */
export type KapiTextResult = {
  kind: "text";
  /** Cuántas respuestas tuvo la pregunta en este lado; va bajo el título. De `respuestas`. */
  answers?: number | undefined;
  /** De `textos` y `textosTotal`. */
  texts: KapiResultTexts;
};

/**
 * Por qué no hay detalle. De `motivo`: `minimo` es `minimum`, `sin_respuestas` es `no_answers` y
 * `no_aplica` es `not_applicable`.
 */
export type KapiResultAbsenceReason = "minimum" | "no_answers" | "not_applicable";

/**
 * Sin detalle. Es un caso aparte, y no un detalle con campos vacíos, para que no pueda llevar
 * ninguna cifra: lo único que se muestra es el mensaje. Con el mismo mensaje en el total y en el
 * corte, se escribe una sola vez.
 */
export type KapiAbsentResult = {
  kind: "absent";
  /** De `motivo`. */
  reason: KapiResultAbsenceReason;
  /** Se muestra tal como llega. De `mensaje`. */
  message: string;
};

/** Los resultados de una pregunta en un lado (el total o el corte), según `kind`. */
export type KapiResultDetail =
  | KapiOptionsResult
  | KapiScaleResult
  | KapiNumberResult
  | KapiDateResult
  | KapiMatrixResult
  | KapiRankingResult
  | KapiTextResult
  | KapiAbsentResult;

/** Una pregunta con sus resultados. De `preguntas[]`. */
export type KapiResultQuestion = {
  /** Id estable. */
  id: string;
  /** El título a la vista. */
  title: string;
  /** Todas las respuestas. De `total`. */
  total: KapiResultDetail;
  /** Las respuestas del filtro; `null` sin filtro. De `corte`. */
  cut: KapiResultDetail | null;
  /** La pregunta sólo existe en versiones anteriores del cuestionario. De `soloVersionesAnteriores`. */
  previousVersionsOnly?: boolean | undefined;
};

/** Cuántas personas respondieron una sección. */
export type KapiResultSectionCounts = {
  /** De `respuestas`. */
  answers: number;
  /** Cuántas marcaron que no les corresponde. De `noCorresponde`. */
  notApplicable: number;
};

/**
 * Las cantidades de una sección en un lado. `"hidden"`: las hay, pero no se pueden mostrar (no llega
 * al mínimo). Es distinto de `null` en el corte, que es «sin filtro».
 */
export type KapiResultSectionSide = KapiResultSectionCounts | "hidden";

/** Una sección con sus preguntas. De `secciones[]`. */
export type KapiResultSection = {
  /** Id estable. De `codigo`. */
  id: string;
  /** El título a la vista. De `titulo`. */
  title: string;
  /** Se responde una vez por elemento, así que una persona puede sumar varias respuestas. De `repetida`. */
  repeated?: boolean | undefined;
  /** De `total`; `"hidden"` si no se puede mostrar. */
  total: KapiResultSectionSide;
  /** Del filtro: `null` sin filtro, `"hidden"` si no se puede mostrar. De `corte`. */
  cut: KapiResultSectionSide | null;
  /** De `preguntas`. */
  questions: readonly KapiResultQuestion[];
};

/** Cuántas personas respondieron. De `participacion`. */
export type KapiResultParticipation = {
  /** Con 0 (una encuesta abierta, sin invitaciones) sólo se muestran las respuestas. De `invitados`. */
  invited: number;
  /** Cuántas de las personas invitadas respondieron. De `respondieron`. */
  responded: number;
  /** De 0 a 100: sólo da el largo de la barra. De `porcentaje`. */
  percentage: number;
  /** El porcentaje escrito, que se muestra tal como llega. De `porcentajeTexto`. */
  percentageText: string;
  /** Cuántas respuestas hay, también las de quienes no tenían invitación. De `respuestas`. */
  answers: number;
};

/** Un valor de un filtro. De `filtros[].valores[]`. */
export type KapiResultFilterOption = {
  /** De `valor`. */
  value: string;
  /** El texto a la vista. De `nombre`. */
  label: string;
  /** Con `false` se ve, pero no se puede elegir. De `disponible`. */
  available: boolean;
};

/** Un filtro. De `filtros[]`. */
export type KapiResultFilter = {
  /** Id estable: la clave en `KapiResultFilterValue`. De `codigo`. */
  id: string;
  /** La etiqueta a la vista. De `nombre`. */
  label: string;
  /** De `valores`. */
  options: readonly KapiResultFilterOption[];
  /** El filtro se ve, pero no se puede usar (por ejemplo, ya hay demasiados puestos). @default false */
  disabled?: boolean | undefined;
};

/** El valor elegido en cada filtro, por el `id` del filtro. Un filtro sin elegir no tiene clave. */
export type KapiResultFilterValue = Readonly<Record<string, string>>;

/** Los resultados de un cuestionario, listos para dibujar. */
export type KapiQuestionnaireResultsData = {
  /** De `participacion`. */
  participation: KapiResultParticipation;
  /** Desde cuántas respuestas se muestra un detalle. De `minimo`. */
  minimum: number;
  /** Cuántas respuestas entran en estos resultados. De `incluidas`. */
  included: number;
  /** Cuántas todavía no entran. De `pendientes`. */
  pending: number;
  /** Un aviso sobre estos resultados, que se muestra tal como llega. De `aviso`. */
  notice?: string | null | undefined;
  /** Los filtros que se ofrecen. De `filtros`. */
  filters: readonly KapiResultFilter[];
  /** Las secciones, en orden. De `secciones`. */
  sections: readonly KapiResultSection[];
};
