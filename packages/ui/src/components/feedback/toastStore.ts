export type CapyToastVariant = "success" | "error" | "info" | "warning";

export type CapyToastItem = {
  id: number;
  variant: CapyToastVariant;
  message: string;
  /** true durante la animación de salida. */
  leaving: boolean;
};

export const TOAST_DEFAULT_DURATION = 2800;
/**
 * Red de seguridad de la salida. El toast se elimina en el `animationend` de `capy-toast-out`
 * (dura `--capy-dur-fast`, así que el tiempo real sale del token); este timer solo actúa si ese
 * evento no llega (p. ej. `animation: none` o pestaña en segundo plano). = dur-fast + margen.
 */
export const TOAST_LEAVE_MS = 200;
/** Tope visual de toasts apilados. */
export const TOAST_MAX = 6;

export type CapyToastStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly CapyToastItem[];
  push: (variant: CapyToastVariant, message: string, duration?: number) => number;
  dismiss: (id: number) => void;
  /** Elimina un toast que ya está saliendo (llamalo en el `animationend` de su salida). */
  remove: (id: number) => void;
};

export type CapyToastStoreOptions = {
  /** Espera máxima de la salida si no llega `animationend` (default `TOAST_LEAVE_MS`). */
  leaveFallbackMs?: number;
};

/** Store imperativo e inmutable (compatible con `useSyncExternalStore`). Exportado para testear. */
export const createToastStore = ({
  leaveFallbackMs = TOAST_LEAVE_MS
}: CapyToastStoreOptions = {}): CapyToastStore => {
  let items: readonly CapyToastItem[] = [];
  let seq = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const dismiss = (id: number) => {
    const it = items.find((x) => x.id === id);
    if (!it || it.leaving) return;
    items = items.map((x) => (x.id === id ? { ...x, leaving: true } : x));
    emit();
    setTimeout(() => remove(id), leaveFallbackMs);
  };

  const remove = (id: number) => {
    // Solo los que están saliendo: el animationend de la entrada no debe borrar nada.
    if (!items.some((x) => x.id === id && x.leaving)) return;
    items = items.filter((x) => x.id !== id);
    emit();
  };

  const push: CapyToastStore["push"] = (variant, message, duration = TOAST_DEFAULT_DURATION) => {
    const id = ++seq;
    items = [{ id, variant, message, leaving: false }, ...items].slice(0, TOAST_MAX);
    emit();
    setTimeout(() => dismiss(id), duration);
    return id;
  };

  return {
    subscribe: (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getSnapshot: () => items,
    push,
    dismiss,
    remove
  };
};

export const toastStore = createToastStore();

/** API imperativa: `capyToast.success("Guardado")` → id. */
export const capyToast = {
  success: (message: string, duration?: number) => toastStore.push("success", message, duration),
  error: (message: string, duration?: number) => toastStore.push("error", message, duration),
  info: (message: string, duration?: number) => toastStore.push("info", message, duration),
  warning: (message: string, duration?: number) => toastStore.push("warning", message, duration),
  dismiss: (id: number) => toastStore.dismiss(id)
};
