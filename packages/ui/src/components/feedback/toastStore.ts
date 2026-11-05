import { normalizeTone, type KapiTone } from "../tone";

/** Tonos de un toast (subconjunto de `KapiTone`). */
export type KapiToastTone = Extract<KapiTone, "success" | "danger" | "info" | "warning">;
/** @deprecated Usar `KapiToastTone`: `error` pasó a llamarse `danger` (sigue aceptado). */
export type KapiToastVariant = "success" | "error" | "info" | "warning";

/** Botón de acción dentro de un toast ("Ver trámite", "Deshacer"). Al hacer click corre `onClick` y cierra el toast. */
export type KapiToastAction = {
  /** Texto del botón. */
  label: string;
  /** Qué hace la acción; después el toast se cierra. */
  onClick: () => void;
};

/** Opciones de un toast (segundo argumento de `kapiToast.success(…)` y compañía). */
export type KapiToastOptions = {
  /** Milisegundos hasta que se cierra solo (default `TOAST_DEFAULT_DURATION`, o `TOAST_ACTION_DURATION` con `action`). */
  duration?: number | undefined;
  /** Botón de acción del toast. */
  action?: KapiToastAction | undefined;
};

export type KapiToastItem = {
  id: number;
  /** Tono del toast (`danger` también para lo que se pidió como `error`). */
  tone: KapiToastTone;
  /** Nombre anterior de `tone`, deprecado. @deprecated Usar `tone`. Conserva el valor viejo: `error` para un toast `danger`. */
  variant: KapiToastVariant;
  message: string;
  /** Acción opcional (botón dentro del toast). */
  action?: KapiToastAction;
  /** true durante la animación de salida. */
  leaving: boolean;
};

export const TOAST_DEFAULT_DURATION = 2800;
/** Duración por defecto de un toast con acción: más larga, para que dé tiempo a llegar al botón. */
export const TOAST_ACTION_DURATION = 6000;
/**
 * Red de seguridad de la salida. El toast se elimina en el `animationend` de `kapi-toast-out`
 * (dura `--kapi-dur-fast`, así que el tiempo real sale del token); este timer solo actúa si ese
 * evento no llega (p. ej. `animation: none` o pestaña en segundo plano). = dur-fast + margen.
 */
export const TOAST_LEAVE_MS = 200;
/** Tope visual de toasts apilados. */
export const TOAST_MAX = 6;

export type KapiToastStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly KapiToastItem[];
  /** Agrega un toast; el tercer argumento es la duración en ms (firma corta) o las opciones. Devuelve el id. */
  push: (tone: KapiToastTone | "error", message: string, options?: number | KapiToastOptions) => number;
  dismiss: (id: number) => void;
  /** Elimina un toast que ya está saliendo (llamalo en el `animationend` de su salida). */
  remove: (id: number) => void;
};

export type KapiToastStoreOptions = {
  /** Espera máxima de la salida si no llega `animationend` (default `TOAST_LEAVE_MS`). */
  leaveFallbackMs?: number;
};

/** Store imperativo e inmutable (compatible con `useSyncExternalStore`). Exportado para testear. */
export const createToastStore = ({
  leaveFallbackMs = TOAST_LEAVE_MS
}: KapiToastStoreOptions = {}): KapiToastStore => {
  let items: readonly KapiToastItem[] = [];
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

  const push: KapiToastStore["push"] = (requested, message, options) => {
    const { duration, action }: KapiToastOptions =
      typeof options === "number" ? { duration: options } : (options ?? {});
    const id = ++seq;
    const tone = normalizeTone(requested);
    const variant: KapiToastVariant = tone === "danger" ? "error" : tone;
    const item: KapiToastItem = {
      id,
      tone,
      variant,
      message,
      leaving: false,
      ...(action ? { action } : {})
    };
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
 * API imperativa: `kapiToast.success("Guardado")` → id. El segundo argumento es la duración en ms o
 * las opciones: `kapiToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } })`.
 */
export const kapiToast = {
  success: (message: string, options?: number | KapiToastOptions) =>
    toastStore.push("success", message, options),
  danger: (message: string, options?: number | KapiToastOptions) =>
    toastStore.push("danger", message, options),
  /** Nombre anterior de `kapiToast.danger`, deprecado. @deprecated Usar `kapiToast.danger` (mismo toast). */
  error: (message: string, options?: number | KapiToastOptions) =>
    toastStore.push("danger", message, options),
  info: (message: string, options?: number | KapiToastOptions) => toastStore.push("info", message, options),
  warning: (message: string, options?: number | KapiToastOptions) =>
    toastStore.push("warning", message, options),
  dismiss: (id: number) => toastStore.dismiss(id)
};
