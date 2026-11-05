import { useCallback, useEffect, useRef } from "react";

/**
 * Buffer del typeahead de una lista (WAI-ARIA): las teclas que llegan dentro de `windowMs` desde la
 * anterior se suman ("me" → "Medicina"); pasado ese tiempo, la próxima tecla empieza de nuevo.
 * Devuelve una función estable que suma la tecla y devuelve el texto acumulado; qué elemento
 * coincide lo decide cada componente con su propia lógica pura.
 *
 * Interno: no se exporta del paquete.
 */
export const useTypeahead = (windowMs: number): ((key: string) => string) => {
  const state = useRef<{ text: string; timer: ReturnType<typeof setTimeout> | undefined }>({
    text: "",
    timer: undefined
  });
  useEffect(() => {
    const current = state.current;
    return () => clearTimeout(current.timer);
  }, []);
  return useCallback(
    (key: string) => {
      const current = state.current;
      clearTimeout(current.timer);
      current.text += key;
      current.timer = setTimeout(() => {
        current.text = "";
        current.timer = undefined;
      }, windowMs);
      return current.text;
    },
    [windowMs]
  );
};
