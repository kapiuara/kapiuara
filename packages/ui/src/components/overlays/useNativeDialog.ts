import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
  type SyntheticEvent
} from "react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { computedStyleOf } from "../../hooks/ownerDocument";
import { trackKeyboard } from "../../hooks/trackKeyboard";
import { useFocusReturn } from "../../hooks/useFocusReturn";
import { usePortalRootOverride } from "../../hooks/portalRoot";
import { createScrollLock, isTrappedDialog, type DismissResolved } from "./dialogUtils";
import { modalStack } from "./modalStack";

/** Nodo donde se montan los diálogos: la raíz `.kapi` (hereda tokens). `null` en SSR. */
export const getPortalRoot = (): HTMLElement | null => resolveKapiRoot();

/**
 * Raíz de portales de un overlay sin ancla: la de `KapiPortalRootProvider` (iframes, shadow DOM) o,
 * sin provider, `getPortalRoot()`.
 */
export const usePortalRoot = (): HTMLElement | null => usePortalRootOverride() ?? getPortalRoot();

/** Bloqueo de scroll del `body` por documento (el principal o el de un iframe), compartido por sus diálogos. */
const scrollLocks = new WeakMap<Document, ReturnType<typeof createScrollLock>>();

const bodyScrollLockOf = (doc: Document) => {
  let lock = scrollLocks.get(doc);
  if (!lock) {
    lock = createScrollLock({
      getTarget: () => doc.body,
      measure: () => ({
        scrollbar: Math.max(0, (doc.defaultView?.innerWidth ?? 0) - doc.documentElement.clientWidth),
        padding: parseFloat(computedStyleOf(doc.body).paddingRight) || 0
      })
    });
    scrollLocks.set(doc, lock);
  }
  return lock;
};

/**
 * Abre el diálogo como modal. Exportada para testearla sola: el camino que importa no se puede
 * reproducir montando componentes (ver el comentario de abajo).
 */
export const openModal = (el: HTMLDialogElement) => {
  if (el.open) return;
  /*
   * Un diálogo desconectado no se abre, y no es una tolerancia: `showModal()` sobre un nodo que no
   * está en el documento TIRA `InvalidStateError`, y no hay nada que mostrar igual.
   *
   * Pasaba de verdad, y el síntoma era una pantalla EN BLANCO. El efecto de montaje llamaba acá sin
   * mirar la conexión, y en el navegador hay un momento en que el nodo ya no está: dos pantallas de
   * carga seguidas, cada una con su propia raíz —una esperando la sesión y otra los permisos—, y el
   * efecto del segundo diálogo corre cuando su nodo salió del documento. El `setTimeout` de
   * `onClose` ya tenía este guard; faltaba acá, que es el camino que corre siempre.
   *
   * Ojo con el orden: el chequeo va DESPUÉS del early return de `el.open` y ANTES de abrir, así un
   * nodo desconectado nunca queda marcado como abierto. Si quedara, el cleanup intentaría cerrarlo
   * y el `openModal` siguiente saldría por el early return sin abrir nada — el diálogo se perdería
   * sin ningún error que lo explique, que es peor que la excepción.
   *
   * No se reproduce en jsdom: depende del momento de la fase de commit del navegador. Por eso el
   * test que lo fija llama a esta función directamente (`useNativeDialog.test.ts`).
   */
  if (!el.isConnected) return;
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
  lockScroll?: boolean | undefined;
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
  // Guarda el foco antes de `showModal()` (declarado antes que el efecto que abre). Se devuelve a mano
  // DESPUÉS de cerrar: con el modal abierto, el fondo es `inert` y no acepta el foco.
  const { restore: restoreFocus } = useFocusReturn(true, { container: ref });

  // El `<dialog>` puede aparecer después de montar el componente, o cambiar de nodo: su raíz de
  // portales se resuelve tarde (la raíz `.kapi` recién existe tras el primer render; un provider de la
  // app puede fijarla después). `opened` es el nodo que este efecto abrió y `generation` lo vuelve a
  // correr cuando el nodo ya no es ese (lo detecta el efecto de abajo).
  const opened = useRef<HTMLDialogElement | null>(null);
  const [generation, setGeneration] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    opened.current = el;
    if (!el) return undefined;
    openModal(el);
    // Registro de modales abiertos: los toasts se mudan adentro del de arriba (ver modalStack).
    const release = modalStack.push(el);
    const unlock = lockScroll ? bodyScrollLockOf(el.ownerDocument).acquire() : undefined;
    const releaseKeyboard = trackKeyboard(el);
    el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      // Antes de cerrar: lo que vive adentro prestado (los toasts) sale mientras sigue conectado.
      release();
      unlock?.();
      releaseKeyboard();
      closeDialog(el);
      restoreFocus();
    };
  }, [lockScroll, restoreFocus, generation]);

  // Sin dependencias a propósito: mira el nodo en cada render. Un nodo nuevo no pasó por `showModal()`
  // y quedaría cerrado para siempre (el diálogo "se pierde"). No encadena: el efecto de arriba deja
  // `opened` igual al nodo, y el render siguiente ya no entra.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (ref.current !== opened.current) setGeneration((n) => n + 1);
  });

  const onCancel = useCallback((e: SyntheticEvent<HTMLDialogElement>) => {
    // Escape: lo controla el padre (montado/desmontado). Si no es cancelable
    // (2º Escape sin interacción en Chrome) el cierre nativo lo maneja onClose.
    // Un diálogo dibujado adentro de este propaga su `cancel` por el árbol de React: no es de este.
    if (e.target !== e.currentTarget) return;
    if (!e.nativeEvent.cancelable) return;
    e.preventDefault();
    requestRef.current?.();
  }, []);

  const onClose = useCallback((e: SyntheticEvent<HTMLDialogElement>) => {
    const el = ref.current;
    if (!el) return; // cierre propio por desmontaje
    if (e.target !== e.currentTarget) return; // `close` de un diálogo dibujado adentro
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
      // El segundo clic de un doble clic en el botón que lo abrió cae en el fondo: no es para cerrar.
      if (hit && e.detail < 2) onClose?.();
    }
  };
};

/**
 * Aviso de desarrollo: sin X ni Escape, el diálogo tiene que traer al menos un botón propio para salir.
 * Se revisa al montar (el contenido ya está en el DOM).
 */
export const useTrappedDialogWarning = (
  name: string,
  resolved: DismissResolved,
  ref: RefObject<HTMLElement | null>
) => {
  const blocked = !resolved.closeButton && !resolved.closeOnEscape;
  useEffect(() => {
    if (!blocked || process.env.NODE_ENV === "production") return;
    if (isTrappedDialog(resolved, ref.current)) {
      console.warn(
        `${name}: sin X ni Escape y sin ningún botón adentro; el usuario no tiene cómo salir. ` +
          "Agrega un botón que llame a onClose (p. ej. en footer)."
      );
    }
    // Sólo al montar: el aviso es una ayuda de desarrollo, no sigue cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked]);
};
