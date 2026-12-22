import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { usePersistentState } from "@kapiuara/ui";
import type { KapiPersistentDiscardReason } from "@kapiuara/ui";
import type { KapiFormAnswers, KapiQuestionnaire } from "../model";
import { EMPTY_FORM_ANSWERS } from "./answersLogic";
import { defaultDraftVersion, isFormAnswers } from "./draftLogic";

/** Opciones de `useQuestionnaireDraft`. */
export type UseQuestionnaireDraftOptions = {
  /** La clave de `localStorage`. Conviene que nombre a la persona y al cuestionario. Con `null` el borrador vive sólo en memoria. */
  key: string | null;
  /** El cuestionario que se responde. */
  questionnaire: Pick<KapiQuestionnaire, "id" | "schemaVersion">;
  /**
   * La versión publicada del cuestionario: un borrador guardado con otra se descarta. Sin ella se
   * usa el `id` del cuestionario, que no cambia cuando se edita una pregunta.
   */
  version?: string | number | undefined;
  /** Cuánto dura un borrador sin tocar, en milisegundos. Sin valor, no vence. */
  maxAge?: number | undefined;
  /** Prefijo de la clave, para que dos apps del mismo origen no se pisen. */
  namespace?: string | undefined;
};

/** Lo que devuelve `useQuestionnaireDraft`: las respuestas, cómo cambiarlas y el estado del borrador. */
export type UseQuestionnaireDraftResult = [
  answers: KapiFormAnswers,
  setAnswers: Dispatch<SetStateAction<KapiFormAnswers>>,
  draft: {
    /** Borra el borrador: después de enviar, o si la persona quiere empezar de nuevo. */
    clear: () => void;
    /**
     * Por qué se descartó lo que había guardado, o `null` si no se descartó nada: `version` (otra
     * versión del cuestionario), `expired` (venció), `invalid` (no tenía forma de respuestas) o
     * `parse` (no se pudo leer). Sirve para avisarle a la persona que empieza de cero.
     */
    discarded: KapiPersistentDiscardReason | null;
  }
];

/**
 * El borrador de un cuestionario en `localStorage`, sobre `usePersistentState` de `@kapiuara/ui`.
 * El recorrido no guarda nada por su cuenta: la app conecta este hook con `value` y `onChange`.
 */
export const useQuestionnaireDraft = ({
  key,
  questionnaire,
  version,
  maxAge,
  namespace
}: UseQuestionnaireDraftOptions): UseQuestionnaireDraftResult => {
  const [discarded, setDiscarded] = useState<KapiPersistentDiscardReason | null>(null);
  const [answers, setAnswers, { clear }] = usePersistentState<KapiFormAnswers>(key, EMPTY_FORM_ANSWERS, {
    version: version ?? defaultDraftVersion(questionnaire),
    validate: isFormAnswers,
    onDiscard: setDiscarded,
    ...(maxAge !== undefined && { maxAge }),
    ...(namespace !== undefined && { namespace })
  });
  const draft = useMemo(() => ({ clear, discarded }), [clear, discarded]);
  return [answers, setAnswers, draft];
};
