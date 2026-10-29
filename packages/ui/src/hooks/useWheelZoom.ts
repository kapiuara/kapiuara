import { useEffect, useRef, type RefObject } from "react";
import { nextWheelZoom } from "./wheelZoomLogic";

export type UseWheelZoomOptions = {
  /** Nivel actual. */
  value: number;
  /** Nivel nuevo, ya acotado y pegado al paso. Sólo se llama si el valor cambió. */
  onChange: (value: number) => void;
  /** Mínimo. */
  min: number;
  /** Máximo. */
  max: number;
  /** Cuánto cambia por cada evento de rueda. */
  step: number;
  /** Sólo con Ctrl/Cmd apretado; sin él la rueda scrollea normal. @default true */
  requireModifier?: boolean | undefined;
  /** Escucha sólo mientras sea true. @default true */
  enabled?: boolean | undefined;
};

/**
 * Zoom con Ctrl + rueda del mouse sobre un elemento. Devolvé el ref al elemento (`<div ref={ref} />`).
 *
 * El pellizco de trackpad llega como eventos `wheel` con `ctrlKey: true`, así que el mismo código cubre
 * los dos gestos. Un paso por evento (ver `nextWheelZoom`): deltaY negativo acerca.
 *
 * POR QUÉ ES UN HOOK Y NO UN `onWheel`: React registra `wheel` como listener PASIVO en el contenedor
 * raíz, y en un listener pasivo `preventDefault()` se ignora sin avisar. Con Ctrl apretado el navegador
 * entonces zoomea la PÁGINA entera además de tu control (medido en Chromium: `defaultPrevented: false`
 * con el listener pasivo, `true` con uno no pasivo). Acá el listener se ata a mano con
 * `{ passive: false }`, que es lo único que le devuelve el zoom al elemento.
 */
export const useWheelZoom = <T extends HTMLElement = HTMLDivElement>(
  options: UseWheelZoomOptions
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;
  const enabled = options.enabled ?? true;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;

    const onWheel = (e: WheelEvent) => {
      const { value, onChange, min, max, step, requireModifier = true } = optsRef.current;
      if (requireModifier && !e.ctrlKey && !e.metaKey) return; // scroll normal: no se toca
      e.preventDefault(); // si no, el navegador zoomea la página entera
      const next = nextWheelZoom(value, e.deltaY, { min, max, step });
      if (next !== value) onChange(next);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [enabled]);

  return ref;
};
