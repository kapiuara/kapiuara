import { useLayoutEffect, useRef, type RefObject } from "react";
import { activeElementOf, activeHTMLElementOf, docOf } from "./ownerDocument";

export type UseFocusReturnOptions = {
  /** La capa: su documento es donde se lee el foco y "perdido" incluye un foco que quedó adentro. */
  container: RefObject<Element | null>;
  /** Adónde volver; sin él, al elemento que tenía el foco cuando la capa se activó. */
  target?: RefObject<HTMLElement | null> | undefined;
  /**
   * Devolución automática al desactivarse (o desmontarse) la capa:
   * `"if-lost"` solo si el foco se perdió (en `body`, en ninguno o adentro de la capa: un Tab que ya
   * lo llevó a otro lado se respeta); `false` (default) no devuelve nada solo: el componente llama a
   * `restore()` cuando corresponde (Escape, elegir un ítem).
   */
  restoreOnDeactivate?: "if-lost" | false | undefined;
};

export type FocusReturn = {
  /** Enfoca `target` o el elemento guardado al activarse (si sigue en el documento). */
  restore: () => void;
};

/**
 * Único lugar que recuerda y devuelve el foco de una capa (menú, panel, diálogo). Al activarse
 * guarda el elemento enfocado en un layout effect: corre antes de que la capa mueva el foco adentro
 * (los `useEffect` de sus hijos y los `showModal()` declarados después en el mismo componente).
 * Declarar este hook ANTES del efecto que mueve el foco. Interno: no se exporta del paquete.
 */
export const useFocusReturn = (
  active: boolean,
  { container, target, restoreOnDeactivate = false }: UseFocusReturnOptions
): FocusReturn => {
  const saved = useRef<HTMLElement | null>(null);
  const latest = useRef({ target, restoreOnDeactivate });
  useLayoutEffect(() => {
    latest.current = { target, restoreOnDeactivate };
  });
  const handle = useRef<FocusReturn | null>(null);
  handle.current ??= {
    restore: () => {
      const to = latest.current.target?.current ?? saved.current;
      if (to?.isConnected) to.focus();
    }
  };

  useLayoutEffect(() => {
    if (!active) return undefined;
    const layer = container.current;
    saved.current = activeHTMLElementOf(layer);
    return () => {
      if (latest.current.restoreOnDeactivate !== "if-lost") return;
      const focused = activeElementOf(layer);
      const lost = !focused || focused === docOf(layer)?.body || (layer?.contains(focused) ?? false);
      if (lost) handle.current?.restore();
    };
    // `container` es un ref estable: solo importa el cambio de `active`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return handle.current;
};
