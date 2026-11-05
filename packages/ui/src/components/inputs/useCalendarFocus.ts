import { useRef, useState } from "react";
import { activeElementOf } from "../../hooks/ownerDocument";

/**
 * Foco de los date pickers (patrón WAI-ARIA date picker dialog):
 * - abrir por foco/click en el campo deja el foco ahí (se puede tipear);
 * - abrir con el botón o con Flecha abajo pide enfocar la grilla (`focusRequest` crece);
 * - `returnFocus` cierra y devuelve el foco al campo sin que su `onFocus` vuelva a abrir.
 */
export const useCalendarFocus = (setOpen: (open: boolean) => void) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const suppressOpen = useRef(false);
  const [focusRequest, setFocusRequest] = useState(0);

  const openFromKeyboard = () => {
    setFocusRequest((n) => n + 1);
    setOpen(true);
  };

  const openFromFocus = () => {
    if (suppressOpen.current) {
      suppressOpen.current = false;
      return;
    }
    setFocusRequest(0);
    setOpen(true);
  };

  const returnFocus = () => {
    setOpen(false);
    const input = inputRef.current;
    if (!input) return;
    suppressOpen.current = true;
    input.focus();
    // Si el campo ya tenía el foco no hubo `focus`: no dejar la supresión colgada.
    if (activeElementOf(input) !== input) suppressOpen.current = false;
    queueMicrotask(() => {
      suppressOpen.current = false;
    });
  };

  return { inputRef, focusRequest, openFromKeyboard, openFromFocus, returnFocus };
};
