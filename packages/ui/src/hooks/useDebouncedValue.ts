import { useCallback, useEffect, useRef, useState } from "react";

/** Opciones de `useDebouncedValue`. */
export type UseDebouncedValueOptions = {
  /**
   * Publica el primer cambio al toque y recién después empieza a esperar. Sirve para que una
   * búsqueda reaccione al primer tecleo y no a los siguientes.
   * @default false
   */
  leading?: boolean | undefined;
};

/** Lo que devuelve `useDebouncedValue`: el valor demorado y la función que corta la espera. */
export type UseDebouncedValueResult<T> = readonly [T, () => void];

/**
 * Demora un valor: devuelve el último que se mantuvo quieto `delay` milisegundos. Cada cambio
 * reinicia la espera, así que tipear rápido publica **una** vez, la última.
 *
 * Para qué sirve: filtrar una tabla, buscar mientras se escribe, o cualquier efecto caro atado a un
 * valor que cambia en cada tecla. El `KapiSelect` con `loadOptions`, el `KapiAutocomplete` y el
 * `KapiFacetedSearch` **ya traen el suyo** (`useAsyncLoader`, que además cancela los pedidos que
 * quedaron viejos): esto es para el estado del lado de la app, no para re-implementar aquello.
 *
 * Desmontar cancela la espera pendiente, así que no actualiza un componente que ya no está.
 *
 * @example
 * ```tsx
 * const [texto, setTexto] = useState("");
 * const [buscado] = useDebouncedValue(texto, 300);
 * const filas = useMemo(() => filtrar(datos, buscado), [datos, buscado]);
 * ```
 */
export const useDebouncedValue = <T>(
  value: T,
  delay: number,
  { leading = false }: UseDebouncedValueOptions = {}
): UseDebouncedValueResult<T> => {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Si ya hay una espera en curso, el próximo cambio NO es el primero de la ráfaga.
  const enRafaga = useRef(false);

  const cancel = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    enRafaga.current = false;
  }, []);

  // El valor inicial ya está publicado por el `useState`, así que la primera corrida no agenda nada.
  const primero = useRef(true);
  useEffect(() => {
    if (primero.current) {
      primero.current = false;
      return undefined;
    }
    if (leading && !enRafaga.current) {
      enRafaga.current = true;
      setDebounced(value);
      // Publicar al toque NO cierra la ráfaga: hay que medir el silencio que la cierra. Sin este
      // timer, una ráfaga de un solo cambio dejaba la bandera en true para siempre (sólo la bajaba
      // el timer de cola, que nunca se agendaba), así que el próximo "primer cambio" —minutos
      // después— salía demorado y la opción cumplía su promesa una sola vez.
      timer.current = setTimeout(() => {
        timer.current = null;
        enRafaga.current = false;
      }, delay);
      return () => {
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = null;
      };
    }
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      enRafaga.current = false;
      setDebounced(value);
    }, delay);
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [value, delay, leading]);

  useEffect(() => cancel, [cancel]);

  return [debounced, cancel] as const;
};
