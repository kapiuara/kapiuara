// Deshacer y rehacer, como un reductor puro: sirve tal cual para `useReducer`.
import type { KapiQuestionnaire } from "../model";
import { isRecord, targetExists } from "./draftLogic";
import type { KapiBuilderTarget } from "./types";

/** Cuántos pasos se recuerdan si la app no dice otra cosa. */
export const KAPI_BUILDER_HISTORY_LIMIT = 100;

/** Un paso guardado: cómo estaba el cuestionario, y dónde fue el cambio. */
export type KapiBuilderHistoryStep = {
  questionnaire: KapiQuestionnaire;
  focus: KapiBuilderTarget | null;
};

/** El cuestionario con lo que se puede deshacer y rehacer. */
export type KapiBuilderHistory = {
  /** El cuestionario actual. */
  present: KapiQuestionnaire;
  /** Lo que se puede deshacer; lo último, al final. */
  past: readonly KapiBuilderHistoryStep[];
  /** Lo que se puede rehacer; lo próximo, al principio. */
  future: readonly KapiBuilderHistoryStep[];
  /** Dónde fue el último cambio, deshecho o rehecho; `null` si no se sabe o si ese lugar no existe ahora. */
  focus: KapiBuilderTarget | null;
  /** El grupo del último cambio, mientras se le pueden sumar otros. */
  group: string | null;
  /** Cuántos pasos se recuerdan. */
  limit: number;
};

/**
 * Lo que puede pasar:
 *
 * - `edit`: un cambio de la persona. Los cambios seguidos con el mismo `group` (por ejemplo
 *   `uso.title`, el id y el campo) son un solo paso;
 * - `close_group`: el próximo cambio empieza un paso nuevo aunque sea del mismo campo (al salir de él);
 * - `undo` y `redo`;
 * - `replace`: la app trajo otro cuestionario. Si es el mismo contenido (volvió del servidor como se
 *   mandó), los pasos se conservan. Si no, se empieza de cero: deshacer hasta algo anterior pisaría
 *   sin aviso lo que la app acaba de cargar.
 */
export type KapiBuilderHistoryAction =
  | {
      type: "edit";
      questionnaire: KapiQuestionnaire;
      group?: string | undefined;
      focus?: KapiBuilderTarget | null | undefined;
    }
  | { type: "close_group" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "replace"; questionnaire: KapiQuestionnaire };

/** El estado inicial, sin nada para deshacer. */
export const createBuilderHistory = (
  questionnaire: KapiQuestionnaire,
  options: {
    /**
     * Cuántos pasos se recuerdan.
     * @default 100
     */
    limit?: number | undefined;
  } = {}
): KapiBuilderHistory => ({
  present: questionnaire,
  past: [],
  future: [],
  focus: null,
  group: null,
  limit: Math.max(0, Math.trunc(options.limit ?? KAPI_BUILDER_HISTORY_LIMIT) || 0)
});

/** Si dos valores son el mismo JSON. El orden de las claves no cuenta, y una en `undefined` es una que no está. */
export const sameJson = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => sameJson(item, b[i]));
  if (!isRecord(a) || !isRecord(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => sameJson(a[key], b[key]));
};

/** Va a un paso guardado y deja en el otro lado cómo volver. */
const travel = (
  state: KapiBuilderHistory,
  step: KapiBuilderHistoryStep
): { back: KapiBuilderHistoryStep; next: KapiBuilderHistory } => ({
  back: { questionnaire: state.present, focus: step.focus },
  next: {
    ...state,
    present: step.questionnaire,
    focus: step.focus !== null && targetExists(step.questionnaire, step.focus) ? step.focus : null,
    group: null
  }
});

/** El reductor de la historia. Devuelve el mismo estado si no hay nada que hacer. */
export const builderHistoryReducer = (
  state: KapiBuilderHistory,
  action: KapiBuilderHistoryAction
): KapiBuilderHistory => {
  switch (action.type) {
    case "edit": {
      if (action.questionnaire === state.present) return state;
      const group = action.group ?? null;
      const focus = action.focus ?? null;
      const joins = group !== null && group === state.group;
      const past = joins ? state.past : [...state.past, { questionnaire: state.present, focus }];
      return {
        ...state,
        present: action.questionnaire,
        past: past.slice(Math.max(0, past.length - state.limit)),
        future: [],
        focus,
        group
      };
    }
    case "close_group":
      return state.group === null ? state : { ...state, group: null };
    case "undo": {
      const step = state.past[state.past.length - 1];
      if (step === undefined) return state;
      const { back, next } = travel(state, step);
      return { ...next, past: state.past.slice(0, -1), future: [back, ...state.future] };
    }
    case "redo": {
      const step = state.future[0];
      if (step === undefined) return state;
      const { back, next } = travel(state, step);
      return { ...next, past: [...state.past, back], future: state.future.slice(1) };
    }
    case "replace":
      if (action.questionnaire === state.present) return state;
      if (sameJson(action.questionnaire, state.present)) return { ...state, present: action.questionnaire };
      return createBuilderHistory(action.questionnaire, { limit: state.limit });
  }
};
