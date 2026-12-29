import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_ELEMENT_SIZE, sameSize, type KapiElementSize } from "./elementSizeLogic";
import { layoutSizeOf } from "./layoutSize";

/** Lo que devuelve `useElementSize`: la ref que hay que colgar y el tamaño medido. */
export type UseElementSizeResult<T extends HTMLElement = HTMLElement> = KapiElementSize & {
  /** Ref callback para el elemento a medir. */
  ref: (node: T | null) => void;
};

/**
 * Mide un elemento y vuelve a medirlo cuando cambia de tamaño.
 *
 * Para qué sirve: decidir desde JS algo que el CSS no puede —cuántas columnas entran, si un texto
 * necesita «ver más», el alto de una fila virtualizada— sin escuchar el `resize` de la ventana, que
 * no se entera cuando el que cambia es un panel lateral y no la ventana.
 *
 * Tres cosas que a mano se olvidan y acá están: observa el elemento con `ResizeObserver` (no la
 * ventana), **no vuelve a renderizar si el tamaño no cambió** —el observador también avisa cuando
 * el elemento se movió— y desconecta al desmontar o al cambiar de elemento.
 *
 * Si `ResizeObserver` no existe (entornos sin DOM, SSR) mide una vez y se queda quieto, en vez de
 * romper.
 *
 * @example
 * ```tsx
 * const { ref, width } = useElementSize<HTMLDivElement>();
 * return <div ref={ref}>{width > 600 ? <Tabla /> : <Tarjetas />}</div>;
 * ```
 */
export const useElementSize = <T extends HTMLElement = HTMLElement>(): UseElementSizeResult<T> => {
  const [size, setSize] = useState<KapiElementSize>(EMPTY_ELEMENT_SIZE);
  const observer = useRef<ResizeObserver | null>(null);

  const medir = useCallback((node: T) => {
    const { width, height } = layoutSizeOf(node);
    setSize((previo) => (sameSize(previo, { width, height }) ? previo : { width, height }));
  }, []);

  // Ref callback en vez de un `useEffect` sobre un `useRef`: así se entera también cuando el nodo
  // cambia por una rama condicional del render, que un efecto con `[]` no vería.
  const ref = useCallback(
    (node: T | null) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!node) return;
      medir(node);
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => medir(node));
      ro.observe(node);
      observer.current = ro;
    },
    [medir]
  );

  useEffect(
    () => () => {
      observer.current?.disconnect();
      observer.current = null;
    },
    []
  );

  return { ref, width: size.width, height: size.height };
};
