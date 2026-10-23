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
  type KapiuaraScrollAxis,
  type ScrollEdges,
  type ScrollMetrics
} from "./scrollEdgesLogic";

export type UseScrollEdgesOptions = {
  /** Eje que scrollea. Default `"x"`. */
  axis?: KapiuaraScrollAxis;
  /** Tolerancia (px) para decidir si un borde "tiene más". Default 1. */
  tolerance?: number;
  /** Fracción de la zona visible que avanza un page. Default 0.85. */
  pageFraction?: number;
};

export type UseScrollEdgesResult<E extends HTMLElement = HTMLElement> = {
  /** Ref del elemento que scrollea (el que tiene `overflow`). */
  ref: RefObject<E | null>;
  /** Bordes con más contenido; ambos `false` mientras no hay medida o no hay desborde. */
  edges: ScrollEdges;
  /** Scrollea un page hacia atrás (`-1`) o adelante (`1`). Instantáneo con movimiento reducido. */
  scrollByPage: (direction: -1 | 1) => void;
  /** Deja `el` visible con un margen en px (default 0), moviendo lo mínimo. */
  reveal: (el: HTMLElement, options?: { padding?: number; instant?: boolean }) => void;
  /** Recalcula los bordes ya. */
  update: () => void;
};

const metricsOf = (el: HTMLElement, axis: KapiuaraScrollAxis): ScrollMetrics =>
  axis === "x"
    ? { position: el.scrollLeft, clientSize: el.clientWidth, scrollSize: el.scrollWidth }
    : { position: el.scrollTop, clientSize: el.clientHeight, scrollSize: el.scrollHeight };

const NONE: ScrollEdges = { start: false, end: false };

/**
 * Detecta qué bordes de un scroller tienen más contenido (para el fade de `KapiuaraScrollArea`) y
 * ofrece paginar y revelar un ítem. Recalcula con scroll/resize vía `onViewportChange` (uno por
 * frame) y con cambios de tamaño del contenedor y de sus hijos vía `ResizeObserver`; la primera
 * medición es sincrónica en el layout effect. Sólo LTR.
 */
export function useScrollEdges<E extends HTMLElement = HTMLElement>({
  axis = "x",
  tolerance = DEFAULT_SCROLL_EDGE_TOLERANCE,
  pageFraction = DEFAULT_PAGE_FRACTION
}: UseScrollEdgesOptions = {}): UseScrollEdgesResult<E> {
  const ref = useRef<E>(null);
  const [edges, setEdges] = useState<ScrollEdges>(NONE);
  const cfg = useRef({ axis, tolerance, pageFraction });
  useLayoutEffect(() => {
    cfg.current = { axis, tolerance, pageFraction };
  });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { axis: a, tolerance: tol } = cfg.current;
    const next = scrollEdges(metricsOf(el, a), tol);
    setEdges((prev) => (sameScrollEdges(prev, next) ? prev : next));
  }, []);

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
  }, []);

  useLayoutEffect(() => {
    update();
    const stopViewport = onViewportChange(update);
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
  }, [update, syncObserved]);

  // Cada render puede sumar/quitar hijos o cambiar el desborde: re-sincroniza y re-mide.
  // `setEdges` tiene guarda de igualdad, así que no entra en loop.
  useLayoutEffect(() => {
    syncObserved();
    update();
  });

  const scrollTo = useCallback((el: HTMLElement, position: number, instant: boolean) => {
    const a = cfg.current.axis;
    const behavior: ScrollBehavior = instant || prefersReducedMotion(el) ? "auto" : "smooth";
    const opts: ScrollToOptions = a === "x" ? { left: position, behavior } : { top: position, behavior };
    if (typeof el.scrollTo === "function") el.scrollTo(opts);
    else if (a === "x") el.scrollLeft = position;
    else el.scrollTop = position;
  }, []);

  const scrollByPage = useCallback(
    (direction: -1 | 1) => {
      const el = ref.current;
      if (!el) return;
      const { axis: a, pageFraction: f } = cfg.current;
      scrollTo(el, pageTarget(metricsOf(el, a), direction, f), false);
    },
    [scrollTo]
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
      const target = revealTarget(
        m,
        a === "x"
          ? { start: rect.left - origin, end: rect.right - origin }
          : { start: rect.top - origin, end: rect.bottom - origin },
        padding
      );
      if (Math.abs(target - m.position) < 0.5) return;
      scrollTo(el, target, instant);
    },
    [scrollTo]
  );

  return { ref, edges, scrollByPage, reveal, update };
}
