import { useLayoutEffect, useMemo, useState, type RefObject } from "react";
import { winOf } from "../../hooks/ownerDocument";
import { onViewportChange } from "../../hooks/rafThrottle";
import {
  activeBreakpoint,
  resolveBreakpoints,
  type KapiBreakpoint,
  type KapiBreakpoints
} from "./gridSpanLogic";

/**
 * Breakpoint activo de una grilla con umbrales propios, medido sobre su ancho. Interno.
 * Sin `breakpoints` no mide nada y devuelve `undefined`: ahí decide el `@container` de `gridSpan.css`.
 * Con `viewport` mide el ancho de la ventana del documento del elemento (`innerWidth`, el mismo que
 * cuenta `@media (min-width)`), suscrito con `onViewportChange`: un listener compartido y un recálculo
 * por frame, no un listener por grilla. Sin `breakpoints` tampoco mide: ahí decide el `@media`.
 * La primera medición es sincrónica (layout effect), así que no hay un frame con el layout por defecto.
 * El estado sólo cambia al cruzar un umbral, no en cada píxel.
 */
export const useGridBreakpoint = (
  ref: RefObject<HTMLElement | null>,
  breakpoints: Partial<Record<KapiBreakpoint, number>> | undefined,
  viewport = false
): KapiBreakpoint | undefined => {
  const [active, setActive] = useState<KapiBreakpoint | undefined>(undefined);
  const enabled = breakpoints !== undefined;
  // Un objeto literal nuevo por render no debe reenganchar el observer: se compara por contenido.
  const key = enabled ? JSON.stringify(breakpoints) : "";
  const resolved = useMemo<KapiBreakpoints | undefined>(
    () =>
      enabled ? resolveBreakpoints(JSON.parse(key) as Partial<Record<KapiBreakpoint, number>>) : undefined,
    [enabled, key]
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !resolved) {
      setActive(undefined);
      return;
    }
    if (viewport) {
      const win = winOf(el);
      if (!win) return;
      const measureViewport = () => setActive(activeBreakpoint(win.innerWidth, resolved));
      measureViewport();
      return onViewportChange(measureViewport, { target: win, events: "resize" });
    }
    const measure = () => setActive(activeBreakpoint(el.clientWidth, resolved));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, resolved, viewport]);

  return enabled ? active : undefined;
};
