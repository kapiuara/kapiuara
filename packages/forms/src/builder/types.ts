// Lo que comparten las operaciones del armador: qué reciben, qué devuelven y cómo nombran un lugar.
import type { KapiFormQuestion, KapiFormSection, KapiQuestionnaire } from "../model";

/** Para qué es un id nuevo. */
export type KapiBuilderIdKind = "section" | "question" | "option" | "row";

/** El pedido de un id nuevo. */
export type KapiBuilderIdRequest = {
  /** Para qué es. */
  kind: KapiBuilderIdKind;
  /** Los ids que ya están usados donde va a ir. */
  taken: ReadonlySet<string>;
};

/**
 * Crea un id. Uno que no cumple la regla del modelo o que ya está usado se reemplaza por uno del
 * paquete; el definitivo sale en `created`.
 */
export type KapiBuilderCreateId = (request: KapiBuilderIdRequest) => string;

/** Lo que un candado fija: `type`, el tipo; `repeat`, estar en una sección repetida o en una que no lo es. */
export type KapiBuilderFixed = "type" | "repeat";

/** Lo que no se puede cambiar de una pregunta. */
export type KapiBuilderLock = {
  /** Qué está fijo. */
  fixes: readonly KapiBuilderFixed[];
  /** El motivo, ya escrito para la persona. */
  reason: string;
};

/** Los candados que da la app, por id de pregunta. */
export type KapiBuilderLocks = Record<string, KapiBuilderLock>;

/** Lo que una operación toma de la app. */
export type KapiBuilderOptions = {
  /** Cómo se crean los ids. Sin valor, `createBuilderIds()`. */
  createId?: KapiBuilderCreateId | undefined;
  /** Lo que está fijo. Una operación que un candado impide devuelve el mismo cuestionario. */
  locks?: KapiBuilderLocks | undefined;
};

/** Lo que puede llevar una regla de visibilidad. */
export type KapiBuilderOwner =
  { kind: "section"; sectionId: string } | { kind: "question"; questionId: string };

/** Una lista de una pregunta: sus opciones (o las columnas de una matriz), o sus filas. */
export type KapiBuilderList = {
  /** El id de la pregunta. */
  questionId: string;
  /** Cuál de sus listas. */
  list: "options" | "rows";
};

/** Una opción o una fila. */
export type KapiBuilderOptionTarget = KapiBuilderList & {
  kind: "option";
  /** El id de la opción o de la fila. */
  optionId: string;
};

/** Un lugar del cuestionario: adónde va el foco. */
export type KapiBuilderTarget =
  | { kind: "questionnaire" }
  | KapiBuilderOwner
  | KapiBuilderOptionTarget
  | { kind: "condition"; owner: KapiBuilderOwner; index: number };

/** Algo que la operación creó. */
export type KapiBuilderCreated = {
  /** Qué es. */
  kind: KapiBuilderIdKind;
  /** Su id nuevo. */
  id: string;
  /** El id de aquello de lo que es copia. */
  copiedFrom?: string | undefined;
};

/**
 * Por qué una operación no se hizo:
 *
 * - `not_found`: no existe lo que nombra;
 * - `locked`: lo impide un candado, con su motivo en `reason`;
 * - `edge`: ya está en la punta;
 * - `limit`: pasaría el máximo;
 * - `not_applicable`: no corresponde a ese tipo de pregunta, o no hay nada que agregar.
 */
export type KapiBuilderRefusal = {
  code: "not_found" | "locked" | "edge" | "limit" | "not_applicable";
  /** El motivo del candado. */
  reason?: string | undefined;
};

/** El resultado de una operación. */
export type KapiBuilderChange = {
  /** El cuestionario nuevo, o el MISMO objeto si nada cambió. */
  questionnaire: KapiQuestionnaire;
  /** Adónde va el foco, o `null` si se queda donde está. */
  focus: KapiBuilderTarget | null;
  /** Lo que se creó, en orden. */
  created: KapiBuilderCreated[];
  /** Cuántas condiciones se quitaron porque miraban algo que ya no está. */
  removedConditions: number;
  /** Por qué no se hizo, o `null` si se hizo (o si no había nada que cambiar). */
  refused: KapiBuilderRefusal | null;
};

type KeyOf<U> = U extends unknown ? keyof U : never;
type ValueOf<U, K> = U extends unknown ? (K extends keyof U ? U[K] : never) : never;

/** Las propiedades de una pregunta que se pueden cambiar. Con `undefined`, la propiedad se quita. */
export type KapiBuilderQuestionPatch = {
  [K in Exclude<KeyOf<KapiFormQuestion>, "id" | "type">]?: ValueOf<KapiFormQuestion, K> | undefined;
};

/** Las propiedades de una sección que se pueden cambiar. Con `undefined`, la propiedad se quita. */
export type KapiBuilderSectionPatch = {
  [K in Exclude<keyof KapiFormSection, "id" | "questions">]?: KapiFormSection[K] | undefined;
};

/** Las propiedades del cuestionario que se pueden cambiar. Con `undefined`, la propiedad se quita. */
export type KapiBuilderQuestionnairePatch = {
  [K in "title" | "description"]?: KapiQuestionnaire[K] | undefined;
};
