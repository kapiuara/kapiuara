import { useCallback, useLayoutEffect, useRef, type MouseEvent, type SyntheticEvent } from "react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { createScrollLock } from "./dialogUtils";
import { modalStack } from "./modalStack";

/** Nodo donde se montan los diálogos: la raíz `.kapi` (hereda tokens). `null` en SSR. */
export const getPortalRoot = (): HTMLElement | null => resolveKapiRoot();

/** Bloqueo de scroll del `body` compartido por todos los diálogos abiertos. */
const bodyScrollLock = createScrollLock({
  getTarget: () => (typeof document === "undefined" ? null : document.body),
  measure: () => ({
    scrollbar: Math.max(0, window.innerWidth - document.documentElement.clientWidth),
    padding: parseFloat(getComputedStyle(document.body).paddingRight) || 0
  })
});

const openModal = (el: HTMLDialogElement) => {
  if (el.open) return;
  if (typeof el.showModal === "function") el.showModal();
  else el.setAttribute("open", ""); // entornos sin <dialog> (jsdom)
};

const closeDialog = (el: HTMLDialogElement) => {
  if (typeof el.close === "function") {
    if (el.open) el.close();
  } else el.removeAttribute("open");
};

export type UseNativeDialogOptions = {
  /**
   * Se llama cuando el usuario pide cerrar (Escape o cierre nativo). Si es
   * `undefined`, el diálogo es bloqueante: Escape se ignora y, si el navegador
   * lo cierra igual, se vuelve a abrir.
   */
  onRequestClose?: (() => void) | undefined;
  /** Bloquea el scroll del `body` mientras está montado. Default true. */
  lockScroll?: boolean;
};

/**
 * Ciclo de vida de un `<dialog>` modal nativo: `showModal()` al montar (focus
 * trap, `inert` del fondo, Escape y `::backdrop` los da el navegador), bloqueo de
 * scroll, foco inicial en `[data-autofocus]` y restauración de foco al desmontar.
 */
export const useNativeDialog = ({ onRequestClose, lockScroll = true }: UseNativeDialogOptions = {}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const requestRef = useRef(onRequestClose);
  useLayoutEffect(() => {
    requestRef.current = onRequestClose;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openModal(el);
    // Registro de modales abiertos: los toasts se mudan adentro del de arriba (ver modalStack).
    const release = modalStack.push(el);
    const unlock = lockScroll ? bodyScrollLock.acquire() : undefined;
    el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      // Antes de cerrar: lo que vive adentro prestado (los toasts) sale mientras sigue conectado.
      release();
      unlock?.();
      closeDialog(el);
      if (previous?.isConnected) previous.focus();
    };
  }, [lockScroll]);

  const onCancel = useCallback((e: SyntheticEvent<HTMLDialogElement>) => {
    // Escape: lo controla el padre (montado/desmontado). Si no es cancelable
    // (2º Escape sin interacción en Chrome) el cierre nativo lo maneja onClose.
    if (!e.nativeEvent.cancelable) return;
    e.preventDefault();
    requestRef.current?.();
  }, []);

  const onClose = useCallback(() => {
    const el = ref.current;
    if (!el) return; // cierre propio por desmontaje
    // `close` es asíncrono: el `close()` del cleanup de StrictMode (mount → cleanup →
    // re-mount) dispara su evento DESPUÉS de que el efecto reabrió el diálogo. Si está
    // abierto, el evento es obsoleto y no es un pedido de cierre del usuario.
    if (el.open) return;
    requestRef.current?.();
    // Si el padre decidió no desmontar, se restablece el modal.
    setTimeout(() => {
      if (el.isConnected && !el.open) {
        openModal(el);
        // Reabierto, quedó último en la top layer: lo que tenía que ir arriba se vuelve a subir.
        modalStack.raise(el);
      }
    }, 0);
  }, []);

  return { ref, dialogProps: { onCancel, onClose } };
};

/** Cierra al hacer click en el fondo (el propio `<dialog>`), no al soltar un drag desde adentro. */
export const useBackdropClose = (onClose: (() => void) | undefined) => {
  const pressedOnBackdrop = useRef(false);
  return {
    onMouseDown: (e: MouseEvent<HTMLDialogElement>) => {
      pressedOnBackdrop.current = e.target === e.currentTarget;
    },
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      const hit = pressedOnBackdrop.current && e.target === e.currentTarget;
      pressedOnBackdrop.current = false;
      if (hit) onClose?.();
    }
  };
};
