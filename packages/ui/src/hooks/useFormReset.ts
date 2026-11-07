import { useCallback, useRef } from "react";

/**
 * Vuelve al valor inicial cuando el `<form>` que contiene al control se resetea.
 *
 * Por qué hace falta. Un `<input>` nativo se resetea solo: el navegador le devuelve el valor de su
 * atributo. Un control compuesto de la librería no, porque su valor vive en estado de React y el
 * `<input type="hidden">` que lo envía es controlado. Medido antes de escribir esto: tras
 * `form.reset()`, `KapiSelect`, `KapiSegmented` y los campos con máscara seguían mandando el valor
 * viejo en el `FormData` y mostrándolo en pantalla, mientras un `KapiCheckbox` al lado se limpiaba
 * como corresponde. El formulario quedaba a medias y nada lo avisaba.
 *
 * Devuelve una ref callback para colgar de cualquier elemento que el componente ya dibuje: desde
 * ahí encuentra su `<form>` con `closest`. Se engancha al elemento y no al `name`, porque el reset
 * nativo limpia TODOS los campos del formulario, tengan nombre o no.
 *
 * El trabajo va en un microtask porque el evento `reset` se dispara ANTES de que el navegador
 * limpie los campos, así que esperar al final de la tarea deja el estado escrito después del reset
 * nativo y no antes. Es defensivo, no cargante: probado quitándolo, los tests siguen en verde,
 * porque los controles son controlados por React y termina ganando su valor igual. Se deja porque
 * el orden sí importaría para cualquier control que leyera el DOM en vez de su estado; si alguna
 * vez molesta, sacarlo no rompe nada medible y este comentario es el permiso para hacerlo.
 */
export const useFormReset = (alResetear: () => void) => {
  const ultimo = useRef(alResetear);
  ultimo.current = alResetear;
  const desuscribir = useRef<(() => void) | null>(null);

  return useCallback((node: Element | null) => {
    desuscribir.current?.();
    desuscribir.current = null;
    const form = node?.closest("form");
    if (!form) return;
    const alReset = () => queueMicrotask(() => ultimo.current());
    form.addEventListener("reset", alReset);
    desuscribir.current = () => form.removeEventListener("reset", alReset);
  }, []);
};
