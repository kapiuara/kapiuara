import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  placePopover,
  popoverMaxHeight,
  samePlacement,
  type KapiPlacePopoverOptions,
  type KapiPopoverAnchor,
  type KapiPopoverPlacement,
  type KapiPopoverSize
} from "../components/overlays/popoverLogic";
import { onViewportChange } from "./rafThrottle";
import { placementViewport } from "./viewportInsetLogic";
import { directionOf } from "./directionLogic";
import { winOf } from "./ownerDocument";

export type UsePlacementOptions = KapiPlacePopoverOptions & {
  /** Sólo se posiciona (y escucha scroll/resize) mientras está abierto. */
  open: boolean;
  /** Condición extra (p. ej. que el portal ya tenga raíz). Default `true`. */
  enabled?: boolean | undefined;
  /** Elemento ancla, o función que devuelve el rect/punto/`null` (sin ancla). */
  anchor: RefObject<HTMLElement | null> | (() => KapiPopoverAnchor);
  /** El elemento flotante: se mide (`offsetWidth/Height`) y se observa su tamaño. */
  floatingRef: RefObject<HTMLElement | null>;
  /** Tamaño a usar mientras no hay medida (o siempre, con `measure: false`). */
  estimate?: KapiPopoverSize | undefined;
  /** Medir el elemento flotante. Default `true`. */
  measure?: boolean | undefined;
  /**
   * Ocultar (`visibility: hidden`) hasta la primera medición. Default `true`. Los menús que toman el
   * foco al abrir lo apagan: un elemento oculto no puede recibir foco.
   */
  hideUntilPlaced?: boolean | undefined;
};

export type UsePlacementResult = {
  /** `null` hasta la primera medición (y con `open` en false). */
  placement: KapiPopoverPlacement | null;
  /** Alto (px) que entra en su lado de lo visible; también en `style`, como `--kapi-float-max`. */
  maxHeight: number | null;
  /** `top`/`left`/`width`/`minWidth` listos para `position: fixed`; oculto hasta medir. */
  style: CSSProperties;
  /** Recalcula ya (p. ej. si cambió el contenido sin cambiar de tamaño observable). */
  update: () => void;
};

const widthKey = (w: KapiPlacePopoverOptions["width"]) =>
  typeof w === "object" ? `max:${w.max}` : String(w);

/**
 * Posiciona un elemento flotante con el motor `placePopover`: mide el ancla y el flotante (o usa
 * `estimate`), se reubica con scroll/resize (`onViewportChange`, uno por frame) y con cambios de
 * tamaño (`ResizeObserver`). La primera medición es sincrónica en el layout effect; una guarda de
 * igualdad evita re-renders en loop; mientras no hay medida, `style` lo deja oculto. Sin `dir`, toma
 * la dirección del `dir` más cercano al ancla (o al flotante): en RTL, `align: "start"` queda a la derecha.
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
  const [placement, setPlacement] = useState<KapiPopoverPlacement | null>(null);
  const [maxHeight, setMaxHeight] = useState<number | null>(null);
  const cfg = useRef({ anchor, floatingRef, estimate, measure, place });
  useLayoutEffect(() => {
    cfg.current = { anchor, floatingRef, estimate, measure, place };
  });

  const update = useCallback(() => {
    const { anchor: a, floatingRef: fRef, estimate: est, measure: doMeasure, place: opts } = cfg.current;
    let target: KapiPopoverAnchor;
    if (typeof a === "function") target = a();
    else if (a.current) target = a.current.getBoundingClientRect();
    else return; // ancla todavía sin montar
    const el = fRef.current;
    const measured = doMeasure && el ? { width: el.offsetWidth, height: el.offsetHeight } : null;
    const size =
      measured && (measured.width > 0 || measured.height > 0 || !est)
        ? measured
        : (est ?? { width: 0, height: 0 });
    // Sin `dir` explícito, el del ancla en el DOM (o el del flotante): en RTL inicio/fin se espejan.
    const dir = opts.dir ?? directionOf(typeof a === "function" ? el : a.current);
    const node = typeof a === "function" ? el : a.current;
    const viewport = placementViewport(node);
    const next = placePopover(target, size, viewport, { ...opts, dir });
    setMaxHeight(popoverMaxHeight(target, next.side, viewport, opts));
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
      setMaxHeight(null);
      return;
    }
    update();
    const { anchor: a, floatingRef: fRef } = cfg.current;
    // Scroll/resize de la ventana del ancla (la del iframe, si vive en uno).
    const view = winOf(typeof a === "function" ? fRef.current : a.current);
    const stopViewport = onViewportChange(update, view ? { target: view } : {});
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => update());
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
    // Con «reducir movimiento» toda propiedad transiciona 0.01ms: sin esto se veía un cuadro en la esquina
    // de la pantalla antes de ir a su lugar. Ningún flotante ubicado así anima sus propiedades.
    transitionProperty: "none",
    visibility: placement || !hideUntilPlaced ? undefined : "hidden",
    // El CSS de cada flotante lo usa de techo y scrollea adentro: `dvh` no descuenta el teclado del celular.
    ...(maxHeight === null ? null : { "--kapi-float-max": `${maxHeight}px` })
  };
  return { placement, maxHeight, style, update };
}
