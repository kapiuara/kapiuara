import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "./reducedMotion";
import { onViewportChange } from "./rafThrottle";
import {
  DEFAULT_PAGE_FRACTION,
  DEFAULT_SCROLL_EDGE_TOLERANCE,
  pageTarget,
  revealTarget,
  sameScrollEdges,
  scrollEdges,
  type KapiScrollAxis,
  type ScrollEdges,
  type ScrollMetrics
} from "./scrollEdgesLogic";
import { directionOf } from "./directionLogic";
import { winOf } from "./ownerDocument";

export type UseScrollEdgesOptions = {
  /** Eje que scrollea. Default `"x"`. */
  axis?: KapiScrollAxis | undefined;
  /** Tolerancia (px) para decidir si un borde "tiene más". Default 1. */
  tolerance?: number | undefined;
  /** Fracción de la zona visible que avanza un page. Default 0.85. */
  pageFraction?: number | undefined;
  /**
   * Ref propio del scroller, para medir un elemento que ya tiene ref (otro hook, el del consumidor) sin
   * crear uno nuevo. Sin valor el hook crea el suyo y lo devuelve en `ref`.
   */
  ref?: RefObject<HTMLElement | null> | undefined;
  /**
   * Apaga la medición (sin observers ni listeners; `edges` queda en `false`). Para quien mide sólo
   * en una configuración y no quiere pagar re-renders en las demás. @default true
   */
  enabled?: boolean | undefined;
};

export type UseScrollEdgesResult<E extends HTMLElement = HTMLElement> = {
  /** Ref del elemento que scrollea (el que tiene `overflow`). */
  ref: RefObject<E | null>;
  /** Bordes con más contenido; ambos `false` mientras no hay medida o no hay desborde. */
  edges: ScrollEdges;
  /** Scrollea un page hacia atrás (`-1`) o adelante (`1`). Instantáneo con movimiento reducido. */
  scrollByPage: (direction: -1 | 1) => void;
  /** Deja `el` visible con un margen en px (default 0), moviendo lo mínimo. */
  reveal: (
    el: HTMLElement,
    options?: { padding?: number | undefined; instant?: boolean | undefined }
  ) => void;
  /** Recalcula los bordes ya. */
  update: () => void;
};

/** `scrollLeft` como distancia desde el inicio: en RTL es 0 al inicio y negativo hacia el fin (spec). */
const inlinePosition = (el: HTMLElement): number =>
  directionOf(el) === "rtl" ? -el.scrollLeft : el.scrollLeft;

const metricsOf = (el: HTMLElement, axis: KapiScrollAxis): ScrollMetrics =>
  axis === "x"
    ? { position: inlinePosition(el), clientSize: el.clientWidth, scrollSize: el.scrollWidth }
    : { position: el.scrollTop, clientSize: el.clientHeight, scrollSize: el.scrollHeight };

const NONE: ScrollEdges = { start: false, end: false };

/**
 * Detecta qué bordes de un scroller tienen más contenido (para el fade de `KapiScrollArea`) y
 * ofrece paginar y revelar un ítem. Recalcula con scroll/resize vía `onViewportChange` (uno por
 * frame, con los listeners de ventana compartidos entre todas las instancias) y con cambios de
 * tamaño del contenedor y de sus hijos vía `ResizeObserver`; la primera
 * medición es sincrónica en el layout effect. En RTL la posición se lee desde el inicio (derecha).
 */
export function useScrollEdges<E extends HTMLElement = HTMLElement>({
  axis = "x",
  tolerance = DEFAULT_SCROLL_EDGE_TOLERANCE,
  pageFraction = DEFAULT_PAGE_FRACTION,
  ref: externalRef,
  enabled = true
}: UseScrollEdgesOptions = {}): UseScrollEdgesResult<E> {
  const ownRef = useRef<E>(null);
  const ref = (externalRef as RefObject<E | null> | undefined) ?? ownRef;
  const [edges, setEdges] = useState<ScrollEdges>(NONE);
  const cfg = useRef({ axis, tolerance, pageFraction, enabled });
  useLayoutEffect(() => {
    cfg.current = { axis, tolerance, pageFraction, enabled };
  });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el || !cfg.current.enabled) return;
    const { axis: a, tolerance: tol } = cfg.current;
    const next = scrollEdges(metricsOf(el, a), tol);
    setEdges((prev) => (sameScrollEdges(prev, next) ? prev : next));
  }, [ref]);

  // Hijos observados: un cambio de contenido no redimensiona al scroller (alto/ancho fijo), así
  // que se observan también los hijos directos; se re-sincronizan en cada render.
  const roRef = useRef<ResizeObserver | null>(null);
  const observed = useRef(new Set<Element>());
  const syncObserved = useCallback(() => {
    const ro = roRef.current;
    const el = ref.current;
    if (!ro || !el) return;
    const current = new Set<Element>([el, ...Array.from(el.children)]);
    observed.current.forEach((node) => {
      if (!current.has(node)) ro.unobserve(node);
    });
    current.forEach((node) => {
      if (!observed.current.has(node)) ro.observe(node);
    });
    observed.current = current;
  }, [ref]);

  useLayoutEffect(() => {
    if (!enabled) {
      setEdges((prev) => (sameScrollEdges(prev, NONE) ? prev : NONE));
      return undefined;
    }
    update();
    // Suscriptor compartido: un solo juego de listeners de la ventana dueña para todos los scrollers
    // (y los indicadores deslizantes), un recálculo por frame.
    const view = winOf(ref.current);
    const stopViewport = onViewportChange(update, view ? { target: view } : {});
    // El `ResizeObserver` sí es por instancia: mira el tamaño de este scroller y de sus hijos, que
    // cambia sin resize de ventana, y su orden de entrega frente a los observers del componente que lo
    // usa (KapiChatThread cuenta con que `edges` se actualice antes que los suyos) no se toca.
    if (typeof ResizeObserver !== "undefined") {
      roRef.current = new ResizeObserver(() => update());
      syncObserved();
    }
    return () => {
      stopViewport();
      roRef.current?.disconnect();
      roRef.current = null;
      observed.current = new Set();
    };
  }, [update, syncObserved, enabled, ref]);

  // Cada render puede sumar/quitar hijos o cambiar el desborde: re-sincroniza y re-mide.
  // `setEdges` tiene guarda de igualdad, así que no entra en loop.
  useLayoutEffect(() => {
    syncObserved();
    update();
  });

  const scrollTo = useCallback((el: HTMLElement, position: number, instant: boolean) => {
    const a = cfg.current.axis;
    const behavior: ScrollBehavior = instant || prefersReducedMotion(el) ? "auto" : "smooth";
    const left = directionOf(el) === "rtl" ? -position : position;
    const opts: ScrollToOptions = a === "x" ? { left, behavior } : { top: position, behavior };
    if (typeof el.scrollTo === "function") el.scrollTo(opts);
    else if (a === "x") el.scrollLeft = left;
    else el.scrollTop = position;
  }, []);

  const scrollByPage = useCallback(
    (direction: -1 | 1) => {
      const el = ref.current;
      if (!el) return;
      const { axis: a, pageFraction: f } = cfg.current;
      scrollTo(el, pageTarget(metricsOf(el, a), direction, f), false);
    },
    [scrollTo, ref]
  );

  const reveal = useCallback<UseScrollEdgesResult<E>["reveal"]>(
    (item, { padding = 0, instant = false } = {}) => {
      const el = ref.current;
      if (!el) return;
      const a = cfg.current.axis;
      const box = el.getBoundingClientRect();
      const rect = item.getBoundingClientRect();
      const border = a === "x" ? el.clientLeft : el.clientTop;
      const origin = (a === "x" ? box.left : box.top) + border;
      const m = metricsOf(el, a);
      // En RTL el inicio es el borde derecho del área visible: las distancias se miden desde ahí.
      const rtlEnd = a === "x" && directionOf(el) === "rtl" ? origin + el.clientWidth : null;
      const target = revealTarget(
        m,
        rtlEnd !== null
          ? { start: rtlEnd - rect.right, end: rtlEnd - rect.left }
          : a === "x"
            ? { start: rect.left - origin, end: rect.right - origin }
            : { start: rect.top - origin, end: rect.bottom - origin },
        padding
      );
      if (Math.abs(target - m.position) < 0.5) return;
      scrollTo(el, target, instant);
    },
    [scrollTo, ref]
  );

  return { ref, edges, scrollByPage, reveal, update };
}
