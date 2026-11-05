import type { RefObject } from "react";
import { useDismiss } from "./useDismiss";

/**
 * Atajo de `useDismiss` solo para el clic afuera (sin Escape: estos controles lo manejan en su
 * propio `onKeyDown`). Llama a `onOutside` con cada `pointerdown` fuera de todas las `zones` (el
 * control y su menú portaleado) mientras `active`; zonas y callback se leen al momento del evento.
 *
 * Interno: no se exporta del paquete.
 */
export const useOutsidePress = (
  active: boolean,
  zones: readonly RefObject<Element | null>[],
  onOutside: (event: PointerEvent) => void
): void => {
  useDismiss(active, {
    zones,
    escape: false,
    onDismiss: (_reason, event) => onOutside(event as PointerEvent)
  });
};
