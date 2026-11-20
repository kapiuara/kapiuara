import { useLayoutEffect, useMemo, useState, type RefObject } from "react";
import {
  activeBreakpoint,
  resolveBreakpoints,
  type KapiBreakpoint,
  type KapiBreakpoints
} from "./gridSpanLogic";

/**
 * Breakpoint activo de una grilla con umbrales propios, medido sobre su ancho. Interno.
 * Sin `breakpoints` no mide nada y devuelve `undefined`: ahí decide el `@container` de `gridSpan.css`.
 * La primera medición es sincrónica (layout effect), así que no hay un frame con el layout por defecto.
 * El estado sólo cambia al cruzar un umbral, no en cada píxel.
 */
export const useGridBreakpoint = (
  ref: RefObject<HTMLElement | null>,
  breakpoints: Partial<Record<KapiBreakpoint, number>> | undefined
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
    const measure = () => setActive(activeBreakpoint(el.clientWidth, resolved));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, resolved]);

  return enabled ? active : undefined;
};
