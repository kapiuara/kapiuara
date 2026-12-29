import { useCallback, useEffect, useLayoutEffect, useRef, type DependencyList, type RefObject } from "react";
import { slidingIndicatorBox, unscaleRect } from "./slidingIndicatorLogic";
import { computedStyleOf, docOf, winOf } from "./ownerDocument";
import { onViewportChange } from "./rafThrottle";
import { layoutSizeOf } from "./layoutSize";

export type UseSlidingIndicatorOptions = {
  /** Clave del ítem activo; `null` oculta el indicador. */
  active: string | number | null;
  /** Dependencias extra que fuerzan re-medir (ítems, variante, pestañas…). */
  deps?: DependencyList | undefined;
  /** Devuelve el elemento activo dentro del contenedor (o `null` si no hay). */
  findActive: (container: HTMLElement) => HTMLElement | null;
  /**
   * Al quedarse sin activo, ocultar conservando la posición para que al volver se deslice desde ahí,
   * en vez de colocarse de golpe. Para un contenedor que aloja varias listas (`KapiNavPanel`): el
   * activo puede quedar un instante sin ver mientras se abre el grupo que lo contiene.
   * @default false
   */
  keepPositionWhenHidden?: boolean | undefined;
};

export type UseSlidingIndicatorResult<C extends HTMLElement = HTMLElement> = {
  /** Ref del contenedor (el que tiene `position: relative` y aloja al indicador). */
  containerRef: RefObject<C | null>;
  /** Ref del `<span>` indicador (absoluto, con clases `is-visible` / `is-ready`). */
  indicatorRef: RefObject<HTMLSpanElement | null>;
  /** Fuerza una re-medición imperativa. */
  remeasure: () => void;
};

/**
 * Motor único del indicador deslizante (rail, tabs…). Mide el ítem activo y mueve el indicador
 * de forma imperativa: sólo toca el DOM, sin re-render. La animación y `prefers-reduced-motion`
 * los resuelve el CSS (transición activada por `is-ready`).
 */
export function useSlidingIndicator<C extends HTMLElement = HTMLElement>({
  active,
  deps,
  findActive,
  keepPositionWhenHidden = false
}: UseSlidingIndicatorOptions): UseSlidingIndicatorResult<C> {
  const containerRef = useRef<C>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  // Último elemento activo medido. Sirve para detectar si la lista se reemplazó (el nodo
  // anterior quedó desmontado) y así snapear en vez de deslizar desde una posición que ya no existe.
  const prevActiveRef = useRef<HTMLElement | null>(null);
  // Última caja escrita. Con el mismo activo, una caja distinta es un ítem que se MOVIÓ (un grupo
  // de arriba que se abre, un panel que cambia de ancho), no una selección nueva.
  const prevBoxRef = useRef("");

  // `findActive` suele ser una función inline: se guarda en un ref para que `measure` sea estable
  // y los observers no se re-suscriban en cada render.
  const findActiveRef = useRef(findActive);
  useLayoutEffect(() => {
    findActiveRef.current = findActive;
  });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const indicator = indicatorRef.current;
    if (!container || !indicator) return;
    const el = findActiveRef.current(container);
    if (!el) {
      // El activo se fue de esta lista (p. ej. pasó a otra sección): ocultamos y además
      // reseteamos `is-ready`, para que al reaparecer el indicador se coloque de una en el
      // nuevo ítem (sin deslizarse desde la posición vieja que había quedado guardada).
      indicator.classList.remove("is-visible");
      if (!keepPositionWhenHidden) {
        indicator.classList.remove("is-ready");
        prevActiveRef.current = null;
        prevBoxRef.current = "";
      }
      return;
    }
    // Si el activo anterior se desmontó (la lista se reemplazó, p. ej. al cambiar de categoría),
    // snapear: deslizar desde una posición de otra lista no tiene sentido. Si el nodo previo sigue
    // montado, es la misma lista y el activo sólo se movió → se mantiene el deslizamiento.
    const prev = prevActiveRef.current;
    if (prev && prev !== el && !prev.isConnected) {
      indicator.classList.remove("is-ready");
    }
    const cs = computedStyleOf(container);
    const outer = container.getBoundingClientRect();
    const size = layoutSizeOf(container);
    const box = slidingIndicatorBox(
      unscaleRect(el.getBoundingClientRect(), outer, size),
      { left: 0, top: 0, ...size },
      { left: container.scrollLeft, top: container.scrollTop },
      { left: parseFloat(cs.borderLeftWidth) || 0, top: parseFloat(cs.borderTopWidth) || 0 }
    );
    const boxKey = `${box.x},${box.y},${box.width},${box.height}`;
    // El mismo activo en otra caja: el indicador va pegado al ítem, sin su transición. Si deslizara,
    // persigue a un ítem que se mueve con otra animación (la de alto de un `KapiPanelGroup`) y queda
    // atrás, pintando el fondo de activo sobre otro ítem: medido, hasta 72px durante medio segundo.
    // `is-ready` vuelve en el cuadro siguiente, así una selección nueva sigue deslizando.
    if (prev === el && prevBoxRef.current !== "" && prevBoxRef.current !== boxKey) {
      indicator.classList.remove("is-ready");
    }
    prevBoxRef.current = boxKey;
    indicator.style.transform = `translate(${box.x}px, ${box.y}px)`;
    indicator.style.width = `${box.width}px`;
    indicator.style.height = `${box.height}px`;
    indicator.classList.add("is-visible");
    // Primer posicionamiento sin transición (evita el vuelo desde 0,0); recién después se anima.
    if (!indicator.classList.contains("is-ready")) {
      requestAnimationFrame(() => indicator.classList.add("is-ready"));
    }
    prevActiveRef.current = el;
  }, [keepPositionWhenHidden]);

  // Layout effect: posiciona el indicador antes del paint al cambiar el activo o las deps.
  // Las deps extra las define el llamador; `measure` es estable (useCallback con []).
  useLayoutEffect(measure, [measure, active, ...(deps ?? [])]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    // El `ResizeObserver` es por instancia a propósito: mira el tamaño del propio contenedor (plegar un
    // panel lo cambia sin resize de ventana) y su orden de entrega respecto de los observers del
    // componente que lo usa no cambia.
    const ro = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    ro?.observe(container);
    // Resize de ventana por el suscriptor compartido: un solo listener de `window` para todos los
    // indicadores y un re-medido por frame. Sólo resize: el indicador vive en coordenadas de su
    // contenedor, así que un scroll de la página no lo mueve.
    const view = winOf(container);
    const stopResize = onViewportChange(measure, { ...(view ? { target: view } : {}), events: "resize" });
    // Una fuente web que termina de cargar cambia el ancho de los ítems sin redimensionar el
    // contenedor (el ResizeObserver no se entera): se re-mide al quedar lista y en cada carga.
    const fonts = docOf(container)?.fonts;
    let alive = true;
    fonts?.addEventListener?.("loadingdone", measure);
    void fonts?.ready?.then(() => {
      if (alive) measure();
    });
    return () => {
      alive = false;
      ro?.disconnect();
      stopResize();
      fonts?.removeEventListener?.("loadingdone", measure);
    };
  }, [measure]);

  return { containerRef, indicatorRef, remeasure: measure };
}
