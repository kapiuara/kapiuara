import { useCallback, useRef, useState, type ReactElement } from "react";
import type { KapiCloseReason } from "../components/closeReason";
import type { KapiLabelsOverride } from "../components/labelsLogic";
import { useLabels } from "../components/locale/KapiLocaleProvider";
import { KapiConfirm } from "../components/overlays/KapiConfirm";

/** Copy de la pregunta de descarte (clave `discardGuard` del provider). */
export type KapiDiscardGuardLabels = {
  /** La pregunta (nombra al diálogo). */
  title: string;
  /** Qué se pierde al descartar. */
  message: string;
  /** Botón que descarta y cierra. */
  discard: string;
  /** Botón que vuelve al formulario. */
  keep: string;
};

export const DEFAULT_DISCARD_GUARD_LABELS: KapiDiscardGuardLabels = {
  title: "¿Descartar los cambios?",
  message: "Si cierras ahora, se van a perder los cambios que no guardaste.",
  discard: "Descartar",
  keep: "Seguir editando"
};

export type UseDiscardGuardOptions = {
  /** Hay cambios sin guardar: con `true`, un pedido de cierre pregunta antes de cerrar. */
  dirty: boolean;
  /** El cierre de verdad: se llama al instante sin cambios, o al elegir «Descartar», con el motivo original. */
  onClose: (reason: KapiCloseReason) => void;
  /** Textos de la pregunta (clave `discardGuard`). */
  labels?: KapiLabelsOverride<KapiDiscardGuardLabels> | undefined;
};

export type UseDiscardGuardResult = {
  /**
   * Cierre con guarda, para el `onClose` del overlay (Escape, fondo, X) y para el «Cancelar» propio
   * (`onClose("cancel")`). Identidad estable.
   */
  onClose: (reason: KapiCloseReason) => void;
  /** La pregunta, lista para dibujar al lado del overlay (`{guard.confirm}`). */
  confirm: ReactElement;
  /** ¿La pregunta está abierta? */
  asking: boolean;
};

/**
 * Guarda de "cambios sin guardar" para un formulario dentro de un overlay (`KapiModal`,
 * `KapiOffcanvas`, `KapiSplitModal`…): mientras `dirty` sea `true`, cerrar por Escape, por el fondo,
 * por la X o por tu «Cancelar» pregunta «¿Descartar los cambios?» antes. «Descartar» llama a tu
 * `onClose` con el motivo original; «Seguir editando» (o Escape sobre la pregunta) la cierra y el
 * foco vuelve a donde estaba. Sin cambios, cierra al instante.
 *
 * Sólo pasa por la guarda lo que llama al `onClose` que devuelve: el cierre propio después de
 * guardar (`setOpen(false)`) no pregunta.
 *
 * ```tsx
 * const guard = useDiscardGuard({ dirty, onClose: () => setOpen(false) });
 * return (<>
 *   <KapiModal open={open} title="Editar" onClose={guard.onClose}
 *     footer={<KapiButton onClick={() => guard.onClose("cancel")}>Cancelar</KapiButton>}>…</KapiModal>
 *   {guard.confirm}
 * </>);
 * ```
 *
 * Para salir de la página (recarga, navegación del router) va `useUnsavedGuard`.
 */
export const useDiscardGuard = ({
  dirty,
  onClose,
  labels
}: UseDiscardGuardOptions): UseDiscardGuardResult => {
  const tx = useLabels("discardGuard", DEFAULT_DISCARD_GUARD_LABELS, labels);
  // Motivo del cierre que espera respuesta; `null` = no se está preguntando.
  const [pending, setPending] = useState<KapiCloseReason | null>(null);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const guardedClose = useCallback((reason: KapiCloseReason) => {
    if (dirtyRef.current) setPending((current) => current ?? reason);
    else onCloseRef.current(reason);
  }, []);
  const discard = () => {
    const reason = pending;
    setPending(null);
    if (reason !== null) onClose(reason);
  };

  const confirm = (
    <KapiConfirm
      open={pending !== null}
      tone="danger"
      title={tx.title}
      message={tx.message}
      confirmLabel={tx.discard}
      cancelLabel={tx.keep}
      onConfirm={discard}
      onClose={() => setPending(null)}
    />
  );

  return { onClose: guardedClose, confirm, asking: pending !== null };
};
