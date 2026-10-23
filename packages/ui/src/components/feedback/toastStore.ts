export type KapiuaraToastVariant = "success" | "error" | "info" | "warning";

/** Botón de acción dentro de un toast ("Ver trámite", "Deshacer"). Al hacer click corre `onClick` y cierra el toast. */
export type KapiuaraToastAction = {
  /** Texto del botón. */
  label: string;
  /** Qué hace la acción; después el toast se cierra. */
  onClick: () => void;
};

/** Opciones de un toast (segundo argumento de `kapiuaraToast.success(…)` y compañía). */
export type KapiuaraToastOptions = {
  /** Milisegundos hasta que se cierra solo (default `TOAST_DEFAULT_DURATION`, o `TOAST_ACTION_DURATION` con `action`). */
  duration?: number | undefined;
  /** Botón de acción del toast. */
  action?: KapiuaraToastAction | undefined;
};

export type KapiuaraToastItem = {
  id: number;
  variant: KapiuaraToastVariant;
  message: string;
  /** Acción opcional (botón dentro del toast). */
  action?: KapiuaraToastAction;
  /** true durante la animación de salida. */
  leaving: boolean;
};

export const TOAST_DEFAULT_DURATION = 2800;
/** Duración por defecto de un toast con acción: más larga, para que dé tiempo a llegar al botón. */
export const TOAST_ACTION_DURATION = 6000;
/**
 * Red de seguridad de la salida. El toast se elimina en el `animationend` de `kapiuara-toast-out`
 * (dura `--kapiuara-dur-fast`, así que el tiempo real sale del token); este timer solo actúa si ese
 * evento no llega (p. ej. `animation: none` o pestaña en segundo plano). = dur-fast + margen.
 */
export const TOAST_LEAVE_MS = 200;
/** Tope visual de toasts apilados. */
export const TOAST_MAX = 6;

export type KapiuaraToastStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly KapiuaraToastItem[];
  /** Agrega un toast; el tercer argumento es la duración en ms (firma corta) o las opciones. Devuelve el id. */
  push: (variant: KapiuaraToastVariant, message: string, options?: number | KapiuaraToastOptions) => number;
  dismiss: (id: number) => void;
  /** Elimina un toast que ya está saliendo (llamalo en el `animationend` de su salida). */
  remove: (id: number) => void;
};

export type KapiuaraToastStoreOptions = {
  /** Espera máxima de la salida si no llega `animationend` (default `TOAST_LEAVE_MS`). */
  leaveFallbackMs?: number;
};

/** Store imperativo e inmutable (compatible con `useSyncExternalStore`). Exportado para testear. */
export const createToastStore = ({
  leaveFallbackMs = TOAST_LEAVE_MS
}: KapiuaraToastStoreOptions = {}): KapiuaraToastStore => {
  let items: readonly KapiuaraToastItem[] = [];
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

  const push: KapiuaraToastStore["push"] = (variant, message, options) => {
    const { duration, action }: KapiuaraToastOptions =
      typeof options === "number" ? { duration: options } : (options ?? {});
    const id = ++seq;
    const item: KapiuaraToastItem = { id, variant, message, leaving: false, ...(action ? { action } : {}) };
    items = [item, ...items].slice(0, TOAST_MAX);
    emit();
    setTimeout(() => dismiss(id), duration ?? (action ? TOAST_ACTION_DURATION : TOAST_DEFAULT_DURATION));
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

/**
 * API imperativa: `kapiuaraToast.success("Guardado")` → id. El segundo argumento es la duración en ms o
 * las opciones: `kapiuaraToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } })`.
 */
export const kapiuaraToast = {
  success: (message: string, options?: number | KapiuaraToastOptions) =>
    toastStore.push("success", message, options),
  error: (message: string, options?: number | KapiuaraToastOptions) =>
    toastStore.push("error", message, options),
  info: (message: string, options?: number | KapiuaraToastOptions) =>
    toastStore.push("info", message, options),
  warning: (message: string, options?: number | KapiuaraToastOptions) =>
    toastStore.push("warning", message, options),
  dismiss: (id: number) => toastStore.dismiss(id)
};
