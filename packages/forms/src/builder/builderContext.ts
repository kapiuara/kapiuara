// Lo que comparten las piezas del armador. Va en dos contextos: el que casi no cambia, que usan las
// tarjetas cerradas, y el de los datos, que cambia con cada tecla y sólo lee lo que está abierto.
import { createContext, useContext } from "react";
import type { KapiFormQuestionType, KapiQuestionnaire } from "../model";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import type { KapiBuilderListOption } from "./builderProps";
import type { KapiQuestionnaireBuilderLabels } from "./labels";
import type { PreviewStart } from "./previewLogic";
import type { OffersProperty } from "./propertiesLogic";
import type { TextLocale } from "./textEditLogic";
import type { KapiBuilderMaxLengths } from "./textLimitsLogic";
import type {
  KapiBuilderChange,
  KapiBuilderLocks,
  KapiBuilderOptions,
  KapiBuilderOptionTarget,
  KapiBuilderOwner,
  KapiBuilderTarget
} from "./types";

/** Lo que está preguntando el armador. */
export type BuilderDialog =
  | { kind: "add"; sectionId: string; index: number }
  | { kind: "take"; questionId: string }
  | { kind: "remove"; target: KapiBuilderOwner | KapiBuilderOptionTarget; name: string };

/** Una operación de la lógica, ya con sus argumentos. */
export type BuilderOperation = (
  questionnaire: KapiQuestionnaire,
  options: KapiBuilderOptions
) => KapiBuilderChange;

export type ApplyOptions = {
  /** Los cambios seguidos con el mismo grupo son un solo paso para deshacer. */
  group?: string | undefined;
  /** Dónde es el cambio, cuando la operación no mueve el foco: ahí vuelve quien lo deshace. */
  at?: KapiBuilderTarget | undefined;
  /** Lo que se anuncia si se hizo. */
  say?: ((change: KapiBuilderChange) => string) | undefined;
};

export type BuilderApi = {
  tx: KapiQuestionnaireBuilderLabels;
  readOnly: boolean;
  /** Es una pantalla angosta: las acciones de cada fila van juntas en un menú. */
  narrow: boolean;
  sectionLevel: 2 | 3 | 4 | 5;
  /** El `id` del DOM de una parte del armador, por su clave (ver `ownerKey`). */
  domId: (key: string) => string;
  /** Hace una operación sobre el cuestionario actual, la manda y lleva el foco. */
  apply: (operation: BuilderOperation, options?: ApplyOptions) => void;
  /** Abre o cierra una pregunta o una sección para editarla. */
  toggle: (owner: KapiBuilderOwner) => void;
  /** Pliega o despliega una sección. */
  fold: (sectionId: string) => void;
  ask: (dialog: BuilderDialog | null) => void;
  startPreview: (start: PreviewStart | null) => void;
};

export type BuilderData = {
  questionnaire: KapiQuestionnaire;
  text: TextLocale;
  types: readonly KapiFormQuestionType[];
  offers: OffersProperty;
  locks: KapiBuilderLocks | undefined;
  lists: readonly KapiBuilderListOption[];
  /** Si se puede escribir el nombre de otra lista. */
  customList: boolean;
  /** Cómo empieza «Se puede saltear» al activar la repetición de una sección. */
  defaultAllowNotApplicable: boolean;
  maxLengths: KapiBuilderMaxLengths | undefined;
  maxConditions: number | undefined;
  errors: readonly KapiQuestionnaireBuilderError[];
};

export const BuilderApiContext = createContext<BuilderApi | null>(null);
export const BuilderDataContext = createContext<BuilderData | null>(null);

const required = <T>(value: T | null): T => {
  if (value === null) throw new Error("Esta pieza va dentro de KapiQuestionnaireBuilder.");
  return value;
};
export const useBuilderApi = (): BuilderApi => required(useContext(BuilderApiContext));
export const useBuilderData = (): BuilderData => required(useContext(BuilderDataContext));

/** La clave de una pregunta o una sección; `field` le suma una parte (`title`, `options.a`). */
export const ownerKey = (owner: KapiBuilderOwner, field?: string): string => {
  const key = owner.kind === "question" ? `q.${owner.questionId}` : `s.${owner.sectionId}`;
  return field === undefined ? key : `${key}.${field}`;
};

/** La clave del contenedor de una pregunta o una sección: su tarjeta entera. */
export const cardKey = (owner: KapiBuilderOwner): string => `card.${ownerKey(owner)}`;

/** Las claves donde puede quedar el foco de un lugar, de la mejor a la peor. */
export const targetKeys = (target: KapiBuilderTarget): string[] => {
  switch (target.kind) {
    case "questionnaire":
      return ["root.title", "root.description", "root.preview"];
    case "condition":
      return [ownerKey(target.owner, `visibleIf.${target.index}`), ownerKey(target.owner)];
    case "option": {
      const owner: KapiBuilderOwner = { kind: "question", questionId: target.questionId };
      return [ownerKey(owner, `${target.list}.${target.optionId}`), ownerKey(owner)];
    }
    default:
      return [ownerKey(target)];
  }
};
