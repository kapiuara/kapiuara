import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  placePopover,
  samePlacement,
  type KapiuaraPlacePopoverOptions,
  type KapiuaraPopoverAnchor,
  type KapiuaraPopoverPlacement,
  type KapiuaraPopoverSize
} from "../components/overlays/popoverLogic";
import { onViewportChange } from "./rafThrottle";

export type UsePlacementOptions = KapiuaraPlacePopoverOptions & {
  /** Sólo se posiciona (y escucha scroll/resize) mientras está abierto. */
  open: boolean;
  /** Condición extra (p. ej. que el portal ya tenga raíz). Default `true`. */
  enabled?: boolean;
  /** Elemento ancla, o función que devuelve el rect/punto/`null` (sin ancla). */
  anchor: RefObject<HTMLElement | null> | (() => KapiuaraPopoverAnchor);
  /** El elemento flotante: se mide (`offsetWidth/Height`) y se observa su tamaño. */
  floatingRef: RefObject<HTMLElement | null>;
  /** Tamaño a usar mientras no hay medida (o siempre, con `measure: false`). */
  estimate?: KapiuaraPopoverSize | undefined;
  /** Medir el elemento flotante. Default `true`. */
  measure?: boolean;
  /**
   * Ocultar (`visibility: hidden`) hasta la primera medición. Default `true`. Los menús que toman el
   * foco al abrir lo apagan: un elemento oculto no puede recibir foco.
   */
  hideUntilPlaced?: boolean;
};

export type UsePlacementResult = {
  /** `null` hasta la primera medición (y con `open` en false). */
  placement: KapiuaraPopoverPlacement | null;
  /** `top`/`left`/`width`/`minWidth` listos para `position: fixed`; oculto hasta medir. */
  style: CSSProperties;
  /** Recalcula ya (p. ej. si cambió el contenido sin cambiar de tamaño observable). */
  update: () => void;
};

const widthKey = (w: KapiuaraPlacePopoverOptions["width"]) =>
  typeof w === "object" ? `max:${w.max}` : String(w);

/**
 * Posiciona un elemento flotante con el motor `placePopover`: mide el ancla y el flotante (o usa
 * `estimate`), se reubica con scroll/resize (`onViewportChange`, uno por frame) y con cambios de
 * tamaño (`ResizeObserver`). La primera medición es sincrónica en el layout effect; una guarda de
 * igualdad evita re-renders en loop; mientras no hay medida, `style` lo deja oculto.
 */
export function usePlacement({
  open,
  enabled = true,
  anchor,
  floatingRef,
  estimate,
  measure = true,
  hideUntilPlaced = true,
  ...place
}: UsePlacementOptions): UsePlacementResult {
  const [placement, setPlacement] = useState<KapiuaraPopoverPlacement | null>(null);
  const cfg = useRef({ anchor, floatingRef, estimate, measure, place });
  useLayoutEffect(() => {
    cfg.current = { anchor, floatingRef, estimate, measure, place };
  });

  const update = useCallback(() => {
    const { anchor: a, floatingRef: fRef, estimate: est, measure: doMeasure, place: opts } = cfg.current;
    let target: KapiuaraPopoverAnchor;
    if (typeof a === "function") target = a();
    else if (a.current) target = a.current.getBoundingClientRect();
    else return; // ancla todavía sin montar
    const el = fRef.current;
    const measured = doMeasure && el ? { width: el.offsetWidth, height: el.offsetHeight } : null;
    const size =
      measured && (measured.width > 0 || measured.height > 0 || !est)
        ? measured
        : (est ?? { width: 0, height: 0 });
    const next = placePopover(target, size, { width: window.innerWidth, height: window.innerHeight }, opts);
    setPlacement((prev) => (samePlacement(prev, next) ? prev : next));
  }, []);

  // Las opciones primitivas como clave: si cambian, se re-mide (las funciones/refs viven en `cfg`).
  const key = [
    place.side,
    place.align,
    place.offset,
    place.margin,
    String(place.flip),
    String(place.shift),
    place.mainMin,
    widthKey(place.width),
    place.dir,
    place.fallback?.x,
    place.fallback?.y,
    estimate?.width,
    estimate?.height,
    measure
  ].join("|");

  useLayoutEffect(() => {
    if (!open || !enabled) {
      setPlacement(null);
      return;
    }
    update();
    const stopViewport = onViewportChange(update);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => update());
    const { anchor: a, floatingRef: fRef } = cfg.current;
    if (fRef.current) ro?.observe(fRef.current);
    if (typeof a !== "function" && a.current) ro?.observe(a.current);
    return () => {
      stopViewport();
      ro?.disconnect();
    };
  }, [open, enabled, key, update]);

  const style: CSSProperties = {
    top: placement?.top ?? 0,
    left: placement?.left ?? 0,
    width: placement?.width,
    minWidth: placement?.minWidth,
    visibility: placement || !hideUntilPlaced ? undefined : "hidden"
  };
  return { placement, style, update };
}
