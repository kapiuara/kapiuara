export type ToastVariant = "success" | "error" | "info" | "warning";

export type ToastItem = {
  id: number;
  variant: ToastVariant;
  message: string;
  /** true durante la animación de salida. */
  leaving: boolean;
};

export const TOAST_DEFAULT_DURATION = 2800;
export const TOAST_LEAVE_MS = 200;
/** Tope visual de toasts apilados. */
export const TOAST_MAX = 6;

export type ToastStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly ToastItem[];
  push: (variant: ToastVariant, message: string, duration?: number) => number;
  dismiss: (id: number) => void;
};

/** Store imperativo e inmutable (compatible con `useSyncExternalStore`). Exportado para testear. */
export const createToastStore = (): ToastStore => {
  let items: readonly ToastItem[] = [];
  let seq = 0;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const dismiss = (id: number) => {
    const it = items.find((x) => x.id === id);
    if (!it || it.leaving) return;
    items = items.map((x) => (x.id === id ? { ...x, leaving: true } : x));
    emit();
    setTimeout(() => {
      items = items.filter((x) => x.id !== id);
      emit();
    }, TOAST_LEAVE_MS);
  };

  const push: ToastStore["push"] = (variant, message, duration = TOAST_DEFAULT_DURATION) => {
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
    dismiss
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
