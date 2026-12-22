import { useCallback, useRef, useState } from "react";
import type { KapiFormAnswers } from "../model";

/** Cambia las respuestas a partir de las últimas, no de las del render que armó el handler. */
export type UpdateFormAnswers = (change: (current: KapiFormAnswers) => KapiFormAnswers) => void;

/**
 * Las respuestas del recorrido, controladas (`value`) o propias (`defaultValue`). Interno.
 *
 * El cambio se arma siempre sobre las ÚLTIMAS respuestas: una subida de archivo termina segundos
 * después de haber empezado, y si escribiera sobre las respuestas de aquel momento borraría todo
 * lo que la persona respondió mientras tanto.
 */
export const useControllableAnswers = (
  value: KapiFormAnswers | undefined,
  defaultValue: KapiFormAnswers,
  onChange: ((answers: KapiFormAnswers) => void) | undefined
): [KapiFormAnswers, UpdateFormAnswers] => {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const answers = controlled ? value : inner;
  const latest = useRef(answers);
  latest.current = answers;
  const notify = useRef(onChange);
  notify.current = onChange;
  const isControlled = useRef(controlled);
  isControlled.current = controlled;

  const update = useCallback<UpdateFormAnswers>((change) => {
    const next = change(latest.current);
    if (next === latest.current) return;
    // Dos cambios seguidos, antes de que React vuelva a dibujar, se encadenan.
    latest.current = next;
    if (!isControlled.current) setInner(next);
    notify.current?.(next);
  }, []);

  return [answers, update];
};
