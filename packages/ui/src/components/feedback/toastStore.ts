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
  /**
   * Milisegundos hasta que se cierra solo (default `TOAST_DEFAULT_DURATION`, o `TOAST_ACTION_DURATION`
   * con `action`). `null` o `Infinity`: persistente, queda hasta que se cierra.
   */
  duration?: number | null | undefined;
  /** Botón de acción del toast. */
  action?: KapiToastAction | undefined;
};

/** Texto de un toast: un string (el título) o título + descripción. */
export type KapiToastMessage = string | { title?: string | undefined; description?: string | undefined };

/** Forma objeto de un toast: `kapiToast.show({ tone, title, description, … })`. */
export type KapiToastShowOptions = KapiToastOptions & {
  /** Tono del toast (`error` se acepta como `danger`). @default "info" */
  tone?: KapiToastTone | "error" | undefined;
  /** Texto principal. */
  title?: string | undefined;
  /** Segunda línea, más chica. */
  description?: string | undefined;
  /** true muestra un spinner en lugar del ícono (lo usa `kapiToast.promise`). */
  loading?: boolean | undefined;
  /** Id propio: si ya hay un toast con ese id, se actualiza en vez de apilar otro. */
  id?: number | undefined;
};

/** Cambios de `kapiToast.update(id, …)`: solo cambia lo que se pasa. */
export type KapiToastUpdate = {
  /** Nuevo tono. */
  tone?: KapiToastTone | "error" | undefined;
  /** Nuevo texto principal. */
  title?: string | undefined;
  /** Nueva descripción; `null` la quita. */
  description?: string | null | undefined;
  /** Nueva acción. */
  action?: KapiToastAction | undefined;
  /** Spinner en lugar del ícono. Al pasar a `false` sin `duration`, arranca la duración por defecto. */
  loading?: boolean | undefined;
  /** Nueva duración: reinicia el timer (`null`/`Infinity` = persistente). */
  duration?: number | null | undefined;
};

/** Textos de `kapiToast.promise`: fijos o calculados con el valor (o el error) de la promesa. */
export type KapiToastPromiseMessages<T> = {
  /** Mientras la promesa está pendiente (toast persistente con spinner). */
  loading: KapiToastMessage;
  /** Al resolver (tono `success`). */
  success: KapiToastMessage | ((value: T) => KapiToastMessage);
  /** Al rechazar (tono `danger`). */
  error: KapiToastMessage | ((error: unknown) => KapiToastMessage);
};

export type KapiToastItem = {
  id: number;
  /** Tono del toast (`danger` también para lo que se pidió como `error`). */
  tone: KapiToastTone;
  /** Nombre anterior de `tone`, deprecado. @deprecated Usar `tone`. Conserva el valor viejo: `error` para un toast `danger`. */
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- alias deprecado, se mantiene hasta 1.0
  variant: KapiToastVariant;
  /** Texto principal (el `title` de la forma objeto). */
  message: string;
  /** Segunda línea opcional. */
  description?: string | undefined;
  /** Acción opcional (botón dentro del toast). */
  action?: KapiToastAction | undefined;
  /** true mientras muestra el spinner (toast de carga). */
  loading: boolean;
  /** Duración vigente en ms; `null` = persistente. */
  duration: number | null;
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
  /** Agrega un toast con la forma objeto (o actualiza el de `id`, si existe). Devuelve el id. */
  show: (options: KapiToastShowOptions) => number;
  /** Cambia un toast vivo; con `duration` (o al terminar de cargar) reinicia su timer. Sin el id, no hace nada. */
  update: (id: number, patch: KapiToastUpdate) => void;
  /** Toast de carga persistente que pasa a `success`/`danger` según la promesa. Devuelve la misma promesa. */
  promise: <T>(
    promise: Promise<T>,
    messages: KapiToastPromiseMessages<T>,
    options?: KapiToastOptions
  ) => Promise<T>;
  dismiss: (id: number) => void;
  /** Elimina un toast que ya está saliendo (llamalo en el `animationend` de su salida). */
  remove: (id: number) => void;
  /** Congela los timers (puntero o foco sobre la pila); cada toast conserva lo que le faltaba. */
  pause: () => void;
  /** Retoma los timers congelados por `pause`. */
  resume: () => void;
};

export type KapiToastStoreOptions = {
  /** Espera máxima de la salida si no llega `animationend` (default `TOAST_LEAVE_MS`). */
  leaveFallbackMs?: number | undefined;
};

/** Máximo de `setTimeout` (2^31 − 1 ms): más que eso dispara al instante, así que cuenta como persistente. */
const MAX_TIMEOUT = 2_147_483_647;

/** `null`, `Infinity` o más del máximo de `setTimeout` = persistente (`null`); sin valor, el default. */
const resolveDuration = (duration: number | null | undefined, hasAction: boolean): number | null => {
  if (duration === null) return null;
  if (duration === undefined || Number.isNaN(duration))
    return hasAction ? TOAST_ACTION_DURATION : TOAST_DEFAULT_DURATION;
  if (duration > MAX_TIMEOUT) return null;
  return Math.max(0, duration);
};

const toText = (m: KapiToastMessage): { title: string; description?: string | undefined } =>
  typeof m === "string"
    ? { title: m }
    : { title: m.title ?? "", ...(m.description !== undefined ? { description: m.description } : {}) };

// eslint-disable-next-line @typescript-eslint/no-deprecated -- alias deprecado, se mantiene hasta 1.0
const variantOf = (tone: KapiToastTone): KapiToastVariant => (tone === "danger" ? "error" : tone);

type Timer = { handle: ReturnType<typeof setTimeout> | null; remaining: number; startedAt: number };

const NO_CONTAINER_WARNING =
  "kapiToast: no hay ningún KapiToastContainer montado, así que el toast no se ve. Monta <KapiToastContainer /> una vez dentro de la raíz .kapi.";

/** Store imperativo e inmutable (compatible con `useSyncExternalStore`). Exportado para testear. */
export const createToastStore = ({
  leaveFallbackMs = TOAST_LEAVE_MS
}: KapiToastStoreOptions = {}): KapiToastStore => {
  let items: readonly KapiToastItem[] = [];
  let seq = 0;
  let paused = false;
  const timers = new Map<number, Timer>();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  let containerCheck = false;
  let warnedNoContainer = false;

  // Aviso (una vez por store): un toast sin contenedor montado no se ve y nada más lo señala. El
  // chequeo va diferido, así un toast mostrado justo antes de que monte el contenedor no avisa.
  const checkContainer = () => {
    if (listeners.size > 0 || containerCheck || warnedNoContainer) return;
    containerCheck = true;
    setTimeout(() => {
      containerCheck = false;
      if (listeners.size > 0 || warnedNoContainer) return;
      warnedNoContainer = true;
      console.warn(NO_CONTAINER_WARNING);
    }, 0);
  };

  const clearTimer = (id: number) => {
    const t = timers.get(id);
    if (t?.handle != null) clearTimeout(t.handle);
    timers.delete(id);
  };

  const startTimer = (id: number, t: Timer) => {
    t.startedAt = Date.now();
    t.handle = setTimeout(() => {
      timers.delete(id);
      dismiss(id);
    }, t.remaining);
  };

  /** (Re)programa el cierre; persistente = sin timer. En pausa queda guardado hasta `resume`. */
  const schedule = (id: number, duration: number | null) => {
    clearTimer(id);
    if (duration === null) return;
    const t: Timer = { handle: null, remaining: duration, startedAt: 0 };
    timers.set(id, t);
    if (!paused) startTimer(id, t);
  };

  const dismiss = (id: number) => {
    const it = items.find((x) => x.id === id);
    if (!it || it.leaving) return;
    clearTimer(id);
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

  const update: KapiToastStore["update"] = (id, patch) => {
    const current = items.find((x) => x.id === id);
    if (!current || current.leaving) return;
    const tone = patch.tone === undefined ? current.tone : normalizeTone(patch.tone);
    const action = patch.action ?? current.action;
    const loading = patch.loading ?? current.loading;
    const restart = patch.duration !== undefined || (current.loading && !loading);
    const duration = restart ? resolveDuration(patch.duration, Boolean(action)) : current.duration;
    const { description: _old, ...rest } = current;
    const description = patch.description === undefined ? current.description : patch.description;
    const next: KapiToastItem = {
      ...rest,
      tone,
      // El alias sigue publicado hasta 1.0 y quien lo lea tiene que encontrarlo con valor.
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- se rellena a propósito
      variant: variantOf(tone),
      loading,
      duration,
      ...(patch.title !== undefined ? { message: patch.title } : {}),
      ...(description != null ? { description } : {}),
      ...(action ? { action } : {})
    };
    items = items.map((x) => (x.id === id ? next : x));
    if (restart) schedule(id, duration);
    emit();
  };

  const show: KapiToastStore["show"] = ({
    id: wanted,
    tone: requested,
    title,
    description,
    loading,
    ...options
  }) => {
    if (wanted !== undefined && items.some((x) => x.id === wanted && !x.leaving)) {
      update(wanted, {
        ...(requested !== undefined ? { tone: requested } : {}),
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(options.action ? { action: options.action } : {}),
        ...(loading !== undefined ? { loading } : {}),
        ...("duration" in options ? { duration: options.duration } : {})
      });
      return wanted;
    }
    const id = wanted ?? ++seq;
    // Un id propio no debe chocar con los automáticos que vengan después.
    seq = Math.max(seq, id);
    items = items.filter((x) => x.id !== id);
    const tone = normalizeTone(requested ?? "info");
    const { action } = options;
    const duration = resolveDuration(options.duration, Boolean(action));
    const item: KapiToastItem = {
      id,
      tone,
      // El alias sigue publicado hasta 1.0 y quien lo lea tiene que encontrarlo con valor.
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- se rellena a propósito
      variant: variantOf(tone),
      message: title ?? "",
      loading: loading ?? false,
      duration,
      leaving: false,
      ...(description !== undefined ? { description } : {}),
      ...(action ? { action } : {})
    };
    const next = [item, ...items];
    // Los que quedan afuera por el tope ya no tienen timer que correr.
    next.slice(TOAST_MAX).forEach((x) => clearTimer(x.id));
    items = next.slice(0, TOAST_MAX);
    schedule(id, duration);
    emit();
    checkContainer();
    return id;
  };

  const push: KapiToastStore["push"] = (tone, message, options) =>
    show({
      tone,
      title: message,
      ...(typeof options === "number" ? { duration: options } : (options ?? {}))
    });

  const promise: KapiToastStore["promise"] = (p, messages, options = {}) => {
    const id = show({ ...options, ...toText(messages.loading), tone: "info", loading: true, duration: null });
    const settle = (tone: KapiToastTone, message: KapiToastMessage) => {
      const { title, description } = toText(message);
      // El toast de carga ya no está (lo cerraron o lo desalojaron los más nuevos): el resultado no se
      // pierde, sale en un toast nuevo.
      if (!items.some((x) => x.id === id && !x.leaving)) {
        show({ ...options, tone, title, ...(description !== undefined ? { description } : {}) });
        return;
      }
      update(id, {
        tone,
        title,
        description: description ?? null,
        loading: false,
        ...(options.duration !== undefined ? { duration: options.duration } : {})
      });
    };
    p.then(
      (value) =>
        settle(
          "success",
          typeof messages.success === "function" ? messages.success(value) : messages.success
        ),
      (error: unknown) =>
        settle("danger", typeof messages.error === "function" ? messages.error(error) : messages.error)
    ).catch(() => {
      // Un texto calculado que lanza no debe dejar una promesa rechazada sin manejar: el toast se cierra.
      dismiss(id);
    });
    return p;
  };

  const pause = () => {
    if (paused) return;
    paused = true;
    const now = Date.now();
    timers.forEach((t) => {
      if (t.handle === null) return;
      clearTimeout(t.handle);
      t.handle = null;
      t.remaining = Math.max(0, t.remaining - (now - t.startedAt));
    });
  };

  const resume = () => {
    if (!paused) return;
    paused = false;
    timers.forEach((t, id) => {
      if (t.handle === null) startTimer(id, t);
    });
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
    show,
    update,
    promise,
    dismiss,
    remove,
    pause,
    resume
  };
};

export const toastStore = createToastStore();

type ToneShortcut = (
  message: string | Omit<KapiToastShowOptions, "tone">,
  options?: number | KapiToastOptions
) => number;

/** Atajo por tono: acepta el texto (firma de siempre) o la forma objeto sin `tone`. */
const shortcut =
  (tone: KapiToastTone): ToneShortcut =>
  (message, options) =>
    typeof message === "string"
      ? toastStore.push(tone, message, options)
      : toastStore.show({ ...message, tone });

/**
 * API imperativa: `kapiToast.success("Guardado")` → id. El segundo argumento es la duración en ms o
 * las opciones: `kapiToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } })`.
 * También la forma objeto: `kapiToast.show({ tone: "warning", title, description, duration: null })`.
 */
export const kapiToast = {
  /** Toast de éxito. Acepta el texto o `{ title, description, … }`. */
  success: shortcut("success"),
  /** Toast de error (se anuncia con prioridad, `aria-live="assertive"`). */
  danger: shortcut("danger"),
  /** Nombre anterior de `kapiToast.danger`, deprecado. @deprecated Usar `kapiToast.danger` (mismo toast). */
  error: shortcut("danger"),
  /** Toast informativo. */
  info: shortcut("info"),
  /** Toast de advertencia. */
  warning: shortcut("warning"),
  /** Forma objeto: `{ tone, title, description, action, duration, id }` → id. `duration: null` = persistente. */
  show: (options: KapiToastShowOptions) => toastStore.show(options),
  /** Cambia un toast vivo (tono, textos, acción, duración; con `duration` reinicia su timer). */
  update: (id: number, patch: KapiToastUpdate) => toastStore.update(id, patch),
  /**
   * Toast de carga persistente (con spinner) que pasa a `success` o `danger` cuando la promesa se
   * resuelve o se rechaza. Los textos pueden ser funciones del valor o del error. Devuelve la misma promesa.
   */
  promise: <T>(promise: Promise<T>, messages: KapiToastPromiseMessages<T>, options?: KapiToastOptions) =>
    toastStore.promise(promise, messages, options),
  /** Cierra un toast (con su animación de salida). */
  dismiss: (id: number) => toastStore.dismiss(id)
};
