import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createLeaveGate, type LeaveGate } from "./unsavedGuardLogic";

/** Mínimo del evento que necesita el handler (facilita testearlo sin DOM real). */
export type BeforeUnloadLike = { preventDefault: () => void; returnValue?: unknown };

/** Handler de `beforeunload`: pide el diálogo nativo del navegador. Puro y exportado para test. */
export const unsavedGuardHandler = (e: BeforeUnloadLike): string => {
  e.preventDefault();
  e.returnValue = ""; // requerido por algunos navegadores
  return "";
};

/** Props listas para esparcir sobre `CapyConfirm` (`<CapyConfirm {...guard.dialogProps} />`). */
export type UnsavedGuardDialogProps = {
  open: boolean;
  variante: "warning";
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** "Descartar y salir". */
  onConfirm: () => void;
  /** "Quedarme" (también X, Escape y click en el fondo). */
  onCancel: () => void;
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
  /** Props para `CapyConfirm` con el copy "Tenés cambios sin guardar / Quedarme / Descartar y salir". */
  dialogProps: UnsavedGuardDialogProps;
};

export type UnsavedGuardOptions = {
  title?: string;
  message?: string;
  stayLabel?: string;
  leaveLabel?: string;
};

/**
 * Guard de "cambios sin guardar".
 *
 * 1. Recarga/cierre de pestaña: mientras `dirty` sea true registra `beforeunload`
 *    (diálogo nativo del navegador).
 * 2. Navegación interna y cierre de modales: la librería NO puede interceptar un router
 *    arbitrario, así que expone la maquinaria de decisión. La app llama
 *    `await confirmLeave()` en sus handlers de navegación / cierre y sólo avanza si
 *    resuelve `true`. Se renderiza el diálogo reusando `CapyConfirm`:
 *
 * ```tsx
 * const guard = useUnsavedGuard(dirty);
 * const close = async () => { if (await guard.confirmLeave()) onClose(); };
 * // router: en tu onClick/navigate → if (await guard.confirmLeave()) navigate("/x");
 * return (<>
 *   <CapyModal onClose={close}>…</CapyModal>
 *   <CapyConfirm {...guard.dialogProps} />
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

  const { title, message, stayLabel, leaveLabel } = options;
  const dialogProps = useMemo<UnsavedGuardDialogProps>(
    () => ({
      open,
      variante: "warning",
      title: title ?? "Tenés cambios sin guardar",
      message: message ?? "Si salís ahora, se van a perder los cambios que no guardaste.",
      confirmLabel: leaveLabel ?? "Descartar y salir",
      cancelLabel: stayLabel ?? "Quedarme",
      onConfirm: onLeave,
      onCancel: onStay
    }),
    [open, title, message, stayLabel, leaveLabel, onLeave, onStay]
  );

  return { confirmLeave, open, onStay, onLeave, dialogProps };
};
