import { useCallback, useEffect, useState, type RefObject } from "react";
import { directionOf } from "../../hooks/directionLogic";
import { layoutSizeOf } from "../../hooks/layoutSize";

/** Lo que devuelve `useTableEdges`. */
export type TableEdges = {
  /** Queda contenido fuera de cuadro a la derecha. */
  cortaDerecha: boolean;
  /** Hay contenido scrolleado por debajo de las fijas de la izquierda. */
  cortaIzquierda: boolean;
  /** Vuelve a medir (llamarlo en el `onScroll` del contenedor). */
  medirBordes: (el: HTMLElement) => void;
};

/**
 * Bordes cortados del área con scroll horizontal de una tabla: prenden el desvanecido y las sombras.
 * Mide al montar, al cambiar `deps` (columnas visibles) y cuando el contenedor cambia de tamaño.
 */
export const useTableEdges = (ref: RefObject<HTMLElement | null>, deps: unknown): TableEdges => {
  /*
   * ¿Queda tabla fuera de cuadro a la derecha?
   *
   * `.kapi-tablewrap` scrollea en horizontal cuando las columnas no entran, y hasta acá no había
   * NINGUNA señal de que eso pasara: el gate de celular mide que el DOCUMENTO no desborde, y un
   * contenedor con `overflow-x: auto` se traga el desborde por dentro, así que pasa en verde con
   * media tabla invisible. Medido a 390px en `pantallas/portal`: cuatro filas terminaban cortadas
   * a cuchillo en el píxel exacto del borde, con el último glifo partido al medio y sin puntos
   * suspensivos. No hay forma de distinguir «Certificado de residencia» de «…de estudios».
   *
   * La sombra de columna fija (`is-sticky-last`) no sirve para esto: marca el límite entre lo
   * congelado y lo que scrollea, no el final del contenido, y está del lado izquierdo.
   */
  const [cortaDerecha, setCortaDerecha] = useState(false);
  /** ¿Hay contenido scrolleado por debajo de las fijas de la izquierda? Prende su sombra. */
  const [cortaIzquierda, setCortaIzquierda] = useState(false);
  const medirBordes = useCallback((el: HTMLElement) => {
    /*
     * El máximo real se mide contra la caja CON la barra de scroll, no contra `clientWidth`.
     *
     * `clientWidth` descuenta la barra vertical; el máximo de `scrollLeft` que el navegador
     * permite, no. Medido en `pantallas/portal` a 390px: `scrollWidth` 1151, `clientWidth` 356 y
     * tope real de `scrollLeft` 785, o sea 1151 menos 366 —los 356 más los 10 de la barra—.
     * Usando `clientWidth` la cuenta daba 795 y la condición quedaba SIEMPRE verdadera: el
     * desvanecido no se apagaba nunca ni llegando al final, prometiendo contenido que no existe.
     * Que es justo la mentira que esto vino a sacar.
     *
     * Y sin la escala de una animación (`layoutSizeOf`): en un modal que entra con `scale` la caja salía
     * 4% más angosta y el difuminado quedaba prendido para siempre.
     *
     * 1px de tolerancia: los anchos de columna son fraccionarios y `scrollWidth` redondea para
     * arriba, así que una tabla que entra justo puede declarar un píxel de desborde que no hay.
     */
    const tope = el.scrollWidth - layoutSizeOf(el).width;
    // Posición lógica: en RTL `scrollLeft` vale 0 al inicio y se vuelve negativo hacia el fin.
    const pos = directionOf(el) === "rtl" ? -el.scrollLeft : el.scrollLeft;
    setCortaDerecha(pos < tope - 1);
    setCortaIzquierda(pos > 1);
  }, []);

  /* El desborde horizontal cambia sin que nadie scrollee: al achicar la ventana, al mostrar u
     ocultar una columna desde el menú, o al montar. Por eso va con su propio observador y no
     colgado del de la virtualización, que sólo existe cuando `virtual`. */
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    medirBordes(el);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => medirBordes(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, medirBordes, deps]);

  return { cortaDerecha, cortaIzquierda, medirBordes };
};
