import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createLeaveGate, type LeaveGate } from "./unsavedGuardLogic";
import { useLabels } from "../components/locale/KapiLocaleProvider";

/** Copy del diálogo (clave `unsavedGuard` del provider); las `options` del hook ganan. */
export type UnsavedGuardLabels = { title: string; message: string; leave: string; stay: string };

export const DEFAULT_UNSAVED_GUARD_LABELS: UnsavedGuardLabels = {
  title: "Tienes cambios sin guardar",
  message: "Si sales ahora, se van a perder los cambios que no guardaste.",
  leave: "Descartar y salir",
  stay: "Quedarme"
};

/** Mínimo del evento que necesita el handler (facilita testearlo sin DOM real). */
export type BeforeUnloadLike = { preventDefault: () => void; returnValue?: unknown };

/** Handler de `beforeunload`: pide el diálogo nativo del navegador. Puro y exportado para test. */
export const unsavedGuardHandler = (e: BeforeUnloadLike): string => {
  e.preventDefault();
  e.returnValue = ""; // requerido por algunos navegadores
  return "";
};

/** Props listas para esparcir sobre `KapiConfirm` (`<KapiConfirm {...guard.dialogProps} />`). */
export type UnsavedGuardDialogProps = {
  open: boolean;
  /** Tono del `KapiConfirm`: siempre `warning`. */
  tone: "warning";
  /** Nombre anterior de `tone`, deprecado. @deprecated Usar `tone`; se conserva para quien lo leía. */
  variant: "warning";
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** "Descartar y salir". */
  onConfirm: () => void;
  /** "Quedarme" (también X, Escape y click en el fondo). */
  onClose: () => void;
};

export type UnsavedGuard = {
  /**
   * `true` si es seguro continuar. Sin cambios resuelve `true` al instante; con cambios
   * abre la confirmación y resuelve según la elección (`true` = descartar y salir).
   */
  confirmLeave: () => Promise<boolean>;
  /** ¿La confirmación está abierta? */
  open: boolean;
  /** El usuario elige quedarse: cierra y `confirmLeave()` resuelve `false`. */
  onStay: () => void;
  /** El usuario elige descartar y salir: cierra y `confirmLeave()` resuelve `true`. */
  onLeave: () => void;
  /** Props para `KapiConfirm` con el copy "Tienes cambios sin guardar / Quedarme / Descartar y salir". */
  dialogProps: UnsavedGuardDialogProps;
};

export type UnsavedGuardOptions = {
  title?: string | undefined;
  message?: string | undefined;
  stayLabel?: string | undefined;
  leaveLabel?: string | undefined;
};

/**
 * Guard de "cambios sin guardar".
 *
 * 1. Recarga/cierre de pestaña: mientras `dirty` sea true registra `beforeunload`
 *    (diálogo nativo del navegador).
 * 2. Navegación interna y cierre de modales: la librería NO puede interceptar un router
 *    arbitrario, así que expone la maquinaria de decisión. La app llama
 *    `await confirmLeave()` en sus handlers de navegación / cierre y sólo avanza si
 *    resuelve `true`. Se renderiza el diálogo reusando `KapiConfirm`:
 *
 * ```tsx
 * const guard = useUnsavedGuard(dirty);
 * const close = async () => { if (await guard.confirmLeave()) onClose(); };
 * // router: en tu onClick/navigate → if (await guard.confirmLeave()) navigate("/x");
 * return (<>
 *   <KapiModal open={open} onClose={close}>…</KapiModal>
 *   <KapiConfirm {...guard.dialogProps} />
 * </>);
 * ```
 */
export const useUnsavedGuard = (dirty: boolean, options: UnsavedGuardOptions = {}): UnsavedGuard => {
  const [open, setOpen] = useState(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const gateRef = useRef<LeaveGate | null>(null);
  if (!gateRef.current) gateRef.current = createLeaveGate(setOpen);
  const gate = gateRef.current;

  useEffect(() => {
    if (!dirty) return undefined;
    window.addEventListener("beforeunload", unsavedGuardHandler);
    return () => window.removeEventListener("beforeunload", unsavedGuardHandler);
  }, [dirty]);

  // Al desmontar con una consulta pendiente, resuelve "quedarse" para no dejar la promesa colgada.
  useEffect(() => () => gate.settle(false), [gate]);

  const confirmLeave = useCallback(() => gate.request(dirtyRef.current), [gate]);
  const onStay = useCallback(() => gate.settle(false), [gate]);
  const onLeave = useCallback(() => gate.settle(true), [gate]);

  const tx = useLabels("unsavedGuard", DEFAULT_UNSAVED_GUARD_LABELS);
  const title = options.title ?? tx.title;
  const message = options.message ?? tx.message;
  const leaveLabel = options.leaveLabel ?? tx.leave;
  const stayLabel = options.stayLabel ?? tx.stay;
  const dialogProps = useMemo<UnsavedGuardDialogProps>(
    () => ({
      open,
      tone: "warning",
      // El alias sigue publicado hasta 1.0 y quien lo lea tiene que encontrarlo con valor.
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- se rellena a propósito
      variant: "warning",
      title,
      message,
      confirmLabel: leaveLabel,
      cancelLabel: stayLabel,
      onConfirm: onLeave,
      onClose: onStay
    }),
    [open, title, message, stayLabel, leaveLabel, onLeave, onStay]
  );

  return { confirmLeave, open, onStay, onLeave, dialogProps };
};
