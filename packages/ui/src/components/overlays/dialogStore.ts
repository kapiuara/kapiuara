import type { ReactNode } from "react";
import type { KapiuaraConfirmVariant } from "./KapiuaraConfirm";

/** Opciones de `kapiuaraConfirm()`: las mismas de `KapiuaraConfirm` sin el estado de apertura. */
export type KapiuaraConfirmOptions = {
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** danger (default) · warning · success · info · question. */
  variant?: KapiuaraConfirmVariant;
  /** Texto del botón de confirmar (default según `variant`). */
  confirmLabel?: string;
  /** Texto del botón de cancelar (default `labels.cancel` de `confirm`). */
  cancelLabel?: string;
  /**
   * Acción al confirmar. Mientras corre, el botón de confirmar muestra un spinner, los dos
   * botones quedan deshabilitados y el diálogo no se cierra. Si resuelve, el diálogo se cierra y
   * la promesa de `kapiuaraConfirm` da `true`; si rechaza, el diálogo sigue abierto con el error
   * adentro y se puede reintentar o cancelar. La promesa tiene que terminar: mientras corre no hay
   * forma de cerrar el diálogo. `kapiuaraCloseDialogs()` lo cierra igual y resuelve `false`, pero la
   * acción ya iniciada sigue su curso.
   */
  onConfirm?: () => unknown | Promise<unknown>;
};

export type KapiuaraAlertDialogVariant = "success" | "error" | "info" | "warning";

/** Opciones de `kapiuaraAlert()`: aviso con un solo botón. */
export type KapiuaraAlertOptions = {
  /** Título del aviso (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** success · error · info (default) · warning: define ícono y color. */
  variant?: KapiuaraAlertDialogVariant;
  /** Texto del botón (default `labels.accept` de `dialog`: "Aceptar"). */
  acceptLabel?: string;
};

/** Pedido en la cola del host: uno por llamada a `kapiuaraConfirm`/`kapiuaraAlert`. */
export type KapiuaraDialogRequest =
  | { id: number; kind: "confirm"; options: KapiuaraConfirmOptions }
  | { id: number; kind: "alert"; options: KapiuaraAlertOptions };

/** Estado de la capa de carga: el mensaje de la carga abierta más reciente. */
export type KapiuaraLoadingState = { message: string | undefined };

export type KapiuaraDialogSnapshot = {
  /** Cabeza de la cola (el diálogo visible) o `null`. */
  dialog: KapiuaraDialogRequest | null;
  /** Capa de carga visible o `null` si no hay ninguna abierta. */
  loading: KapiuaraLoadingState | null;
};

/** Handle de una carga abierta con `kapiuaraLoading()`. */
export type KapiuaraLoadingHandle = {
  /** Cambia el mensaje de esta carga. */
  update: (message: string) => void;
  /** Cierra esta carga; repetirlo no hace nada. */
  close: () => void;
};

export type KapiuaraLoadingTask<T> = Promise<T> | (() => Promise<T>);

export type KapiuaraDialogStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => KapiuaraDialogSnapshot;
  /** Encola una confirmación: `true` al confirmar, `false` ante cualquier cierre. */
  confirm: (options: KapiuaraConfirmOptions) => Promise<boolean>;
  /** Encola un aviso: se resuelve al cerrarse. */
  alert: (options: KapiuaraAlertOptions) => Promise<void>;
  /**
   * Resuelve la cabeza de la cola (si `id` coincide) y pasa al siguiente. `confirmed` es la
   * respuesta de una confirmación; en un aviso se ignora (siempre resuelve `undefined`).
   */
  settle: (id: number, confirmed: boolean) => void;
  /** Resuelve toda la cola como cerrada (confirm `false`, alert `undefined`) y cierra las cargas. */
  closeAll: () => void;
  /** Abre una carga bloqueante. Encolar un diálogo la cierra (como SweetAlert). */
  loading: (message?: string) => KapiuaraLoadingHandle;
  /**
   * Abre una carga mientras corre `task` y la cierra al terminar (también si falla). Un diálogo
   * encolado durante la tarea la oculta en vez de cerrarla: vuelve al cerrarse el diálogo.
   */
  run: <T>(task: KapiuaraLoadingTask<T>, message?: string) => Promise<T>;
};

type Pending = { request: KapiuaraDialogRequest; resolve: (confirmed: boolean) => void };

/** Avisa (una vez por store) que se encoló un diálogo sin ningún host que lo muestre. */
const NO_HOST_WARNING =
  "kapiuaraConfirm/kapiuaraAlert: no hay ningún KapiuaraDialogHost montado. El diálogo queda en cola hasta que se monte uno.";

/**
 * Store imperativo para `useSyncExternalStore`: guarda estado mutable en un closure (cola de
 * diálogos y cargas abiertas) y emite snapshots inmutables. Sin DOM ni React: testeable.
 */
export const createDialogStore = (): KapiuaraDialogStore => {
  let queue: readonly Pending[] = [];
  // `owned`: la abrió `run`, que la cierra al terminar su tarea; abrir un diálogo no la reemplaza.
  let loadings: ReadonlyArray<{ id: number; message: string | undefined; owned: boolean }> = [];
  let seq = 0;
  let snapshot: KapiuaraDialogSnapshot = { dialog: null, loading: null };
  const listeners = new Set<() => void>();
  // Aviso "sin host": se chequea un tick después de encolar (el host se suscribe en su efecto, que puede correr
  // después del efecto que pidió el diálogo) y se rearma cuando un host se suscribe.
  let noHostCheck = false;
  let warnedNoHost = false;

  const commit = () => {
    const top = loadings[loadings.length - 1];
    snapshot = {
      dialog: queue[0]?.request ?? null,
      loading: top ? { message: top.message } : null
    };
    listeners.forEach((l) => l());
  };

  const enqueue = (request: KapiuaraDialogRequest, resolve: (confirmed: boolean) => void) => {
    queue = [...queue, { request, resolve }];
    // Como SweetAlert, abrir un diálogo reemplaza a las cargas abiertas con `kapiuaraLoading()`: el patrón
    // `kapiuaraLoading(); api().then(() => kapiuaraAlert(…))` no deja ninguna detrás. Las de `run` siguen (ocultas
    // mientras haya un diálogo): `kapiuaraLoading.run(async () => { if (await kapiuaraConfirm(…)) await save(); })`.
    loadings = loadings.filter((l) => l.owned);
    commit();
    if (listeners.size > 0 || noHostCheck) return;
    noHostCheck = true;
    setTimeout(() => {
      noHostCheck = false;
      if (listeners.size > 0 || queue.length === 0 || warnedNoHost) return;
      warnedNoHost = true;
      console.warn(NO_HOST_WARNING);
    }, 0);
  };

  const settle: KapiuaraDialogStore["settle"] = (id, confirmed) => {
    const head = queue[0];
    if (!head || head.request.id !== id) return;
    queue = queue.slice(1);
    // Primero se resuelve: un suscriptor que lanza en el aviso no puede perder la respuesta.
    head.resolve(confirmed);
    commit();
  };

  const closeAll = () => {
    if (queue.length === 0 && loadings.length === 0) return;
    const settled = queue;
    queue = [];
    loadings = [];
    settled.forEach((p) => p.resolve(false));
    commit();
  };

  const open = (message: string | undefined, owned: boolean): KapiuaraLoadingHandle => {
    const id = ++seq;
    loadings = [...loadings, { id, message, owned }];
    commit();
    return {
      update: (next) => {
        if (!loadings.some((l) => l.id === id)) return;
        loadings = loadings.map((l) => (l.id === id ? { ...l, message: next } : l));
        commit();
      },
      close: () => {
        if (!loadings.some((l) => l.id === id)) return;
        loadings = loadings.filter((l) => l.id !== id);
        commit();
      }
    };
  };

  const loading: KapiuaraDialogStore["loading"] = (message) => open(message, false);

  return {
    subscribe: (l) => {
      listeners.add(l);
      warnedNoHost = false;
      return () => {
        listeners.delete(l);
      };
    },
    getSnapshot: () => snapshot,
    confirm: (options) =>
      new Promise<boolean>((resolve) => enqueue({ id: ++seq, kind: "confirm", options }, resolve)),
    alert: (options) =>
      new Promise<void>((resolve) => enqueue({ id: ++seq, kind: "alert", options }, () => resolve())),
    settle,
    closeAll,
    loading,
    run: async (task, message) => {
      const handle = open(message, true);
      try {
        return await (typeof task === "function" ? task() : task);
      } finally {
        handle.close();
      }
    }
  };
};

/** Store global que usan `kapiuaraConfirm`/`kapiuaraAlert`/`kapiuaraLoading` y `KapiuaraDialogHost`. */
export const dialogStore = createDialogStore();

/** Confirmación imperativa: `if (await kapiuaraConfirm({ title: "¿Eliminar?" })) …`. */
export const kapiuaraConfirm = (options: KapiuaraConfirmOptions): Promise<boolean> =>
  dialogStore.confirm(options);

/** Aviso imperativo con un solo botón: `await kapiuaraAlert({ title: "Guardado", variant: "success" })`. */
export const kapiuaraAlert = (options: KapiuaraAlertOptions): Promise<void> => dialogStore.alert(options);

/**
 * Cierra todo: resuelve los diálogos en cola como cerrados (`kapiuaraConfirm` → `false`,
 * `kapiuaraAlert` → `undefined`) y cierra todas las cargas abiertas.
 */
export const kapiuaraCloseDialogs = (): void => dialogStore.closeAll();

/**
 * Texto a mostrar por el rechazo de un `onConfirm`: `error.message` o el string rechazado; `null`
 * para cualquier otro valor o un texto vacío (el host usa el label `confirm.error`). Nunca lanza.
 */
export const confirmErrorMessage = (error: unknown): string | null => {
  const text = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return typeof text === "string" && text !== "" ? text : null;
};

/**
 * Carga bloqueante imperativa: `const h = kapiuaraLoading("Guardando…"); … h.close()`, o
 * `await kapiuaraLoading.run(guardar(), "Guardando…")`, que cierra en el `finally`.
 */
export const kapiuaraLoading = Object.assign(
  (message?: string): KapiuaraLoadingHandle => dialogStore.loading(message),
  {
    run: <T>(task: KapiuaraLoadingTask<T>, message?: string): Promise<T> => dialogStore.run(task, message)
  }
);
