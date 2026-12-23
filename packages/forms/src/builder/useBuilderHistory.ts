import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { KapiQuestionnaire } from "../model";
import { builderHistoryReducer, createBuilderHistory } from "./historyLogic";
import type { KapiBuilderHistory, KapiBuilderHistoryAction } from "./historyLogic";

/**
 * La historia de un valor controlado. El cuestionario lo tiene la app: acá se guarda cómo volver, y
 * si la app trae otro que no salió de `onChange`, se empieza de cero.
 */
export const useBuilderHistory = (
  questionnaire: KapiQuestionnaire,
  onChange: (questionnaire: KapiQuestionnaire) => void
) => {
  const [initial] = useState(() => createBuilderHistory(questionnaire));
  const history = useRef<KapiBuilderHistory>(initial);
  // Lo último que se sabe: el valor de la app, o lo que se le acaba de mandar en este mismo evento.
  const current = useRef(questionnaire);
  const seen = useRef(questionnaire);
  const send = useRef(onChange);
  const [can, setCan] = useState({ undo: false, redo: false });

  const run = useCallback((action: KapiBuilderHistoryAction): KapiBuilderHistory => {
    const next = builderHistoryReducer(history.current, action);
    history.current = next;
    const undo = next.past.length > 0;
    const redo = next.future.length > 0;
    setCan((before) => (before.undo === undo && before.redo === redo ? before : { undo, redo }));
    return next;
  }, []);

  useLayoutEffect(() => {
    send.current = onChange;
    current.current = questionnaire;
    if (seen.current === questionnaire) return;
    seen.current = questionnaire;
    if (history.current.present !== questionnaire) run({ type: "replace", questionnaire });
  });

  /** Corre una acción y manda el resultado si cambió algo. */
  const dispatch = useCallback(
    (action: KapiBuilderHistoryAction): KapiBuilderHistory => {
      // La app no aplicó el cambio anterior: se sigue desde lo que muestra.
      if (action.type === "edit" && history.current.present !== current.current)
        run({ type: "replace", questionnaire: current.current });
      const before = history.current.present;
      const next = run(action);
      if (next.present !== before) {
        current.current = next.present;
        send.current(next.present);
      }
      return next;
    },
    [run]
  );
  return { can, dispatch, current, history };
};
