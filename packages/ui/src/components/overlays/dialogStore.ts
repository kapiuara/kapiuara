import type { ReactNode } from "react";
import type { CapyConfirmVariant } from "./CapyConfirm";

/** Opciones de `capyConfirm()`: las mismas de `CapyConfirm` sin el estado de apertura. */
export type CapyConfirmOptions = {
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** danger (default) · warning · success · info · question. */
  variant?: CapyConfirmVariant;
  /** Texto del botón de confirmar (default según `variant`). */
  confirmLabel?: string;
  /** Texto del botón de cancelar (default `labels.cancel` de `confirm`). */
  cancelLabel?: string;
  /**
   * Acción al confirmar. Mientras corre, el botón de confirmar muestra un spinner, los dos
   * botones quedan deshabilitados y el diálogo no se cierra. Si resuelve, el diálogo se cierra y
   * la promesa de `capyConfirm` da `true`; si rechaza, el diálogo sigue abierto con el error
   * adentro y se puede reintentar o cancelar. La promesa tiene que terminar: mientras corre no hay
   * forma de cerrar el diálogo. `capyCloseDialogs()` lo cierra igual y resuelve `false`, pero la
   * acción ya iniciada sigue su curso.
   */
  onConfirm?: () => unknown | Promise<unknown>;
};

export type CapyAlertDialogVariant = "success" | "error" | "info" | "warning";

/** Opciones de `capyAlert()`: aviso con un solo botón. */
export type CapyAlertOptions = {
  /** Título del aviso (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** success · error · info (default) · warning: define ícono y color. */
  variant?: CapyAlertDialogVariant;
  /** Texto del botón (default `labels.accept` de `dialog`: "Aceptar"). */
  acceptLabel?: string;
};

/** Pedido en la cola del host: uno por llamada a `capyConfirm`/`capyAlert`. */
export type CapyDialogRequest =
  | { id: number; kind: "confirm"; options: CapyConfirmOptions }
  | { id: number; kind: "alert"; options: CapyAlertOptions };

/** Estado de la capa de carga: el mensaje de la carga abierta más reciente. */
export type CapyLoadingState = { message: string | undefined };

export type CapyDialogSnapshot = {
  /** Cabeza de la cola (el diálogo visible) o `null`. */
  dialog: CapyDialogRequest | null;
  /** Capa de carga visible o `null` si no hay ninguna abierta. */
  loading: CapyLoadingState | null;
};

/** Handle de una carga abierta con `capyLoading()`. */
export type CapyLoadingHandle = {
  /** Cambia el mensaje de esta carga. */
  update: (message: string) => void;
  /** Cierra esta carga; repetirlo no hace nada. */
  close: () => void;
};

export type CapyLoadingTask<T> = Promise<T> | (() => Promise<T>);

export type CapyDialogStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => CapyDialogSnapshot;
  /** Encola una confirmación: `true` al confirmar, `false` ante cualquier cierre. */
  confirm: (options: CapyConfirmOptions) => Promise<boolean>;
  /** Encola un aviso: se resuelve al cerrarse. */
  alert: (options: CapyAlertOptions) => Promise<void>;
  /**
   * Resuelve la cabeza de la cola (si `id` coincide) y pasa al siguiente. `confirmed` es la
   * respuesta de una confirmación; en un aviso se ignora (siempre resuelve `undefined`).
   */
  settle: (id: number, confirmed: boolean) => void;
  /** Resuelve toda la cola como cerrada (confirm `false`, alert `undefined`) y cierra las cargas. */
  closeAll: () => void;
  /** Abre una carga bloqueante. Encolar un diálogo la cierra (como SweetAlert). */
  loading: (message?: string) => CapyLoadingHandle;
  /**
   * Abre una carga mientras corre `task` y la cierra al terminar (también si falla). Un diálogo
   * encolado durante la tarea la oculta en vez de cerrarla: vuelve al cerrarse el diálogo.
   */
  run: <T>(task: CapyLoadingTask<T>, message?: string) => Promise<T>;
};

type Pending = { request: CapyDialogRequest; resolve: (confirmed: boolean) => void };

/** Avisa (una vez por store) que se encoló un diálogo sin ningún host que lo muestre. */
const NO_HOST_WARNING =
  "capyConfirm/capyAlert: no hay ningún CapyDialogHost montado. El diálogo queda en cola hasta que se monte uno.";

/**
 * Store imperativo para `useSyncExternalStore`: guarda estado mutable en un closure (cola de
 * diálogos y cargas abiertas) y emite snapshots inmutables. Sin DOM ni React: testeable.
 */
export const createDialogStore = (): CapyDialogStore => {
  let queue: readonly Pending[] = [];
  // `owned`: la abrió `run`, que la cierra al terminar su tarea; abrir un diálogo no la reemplaza.
  let loadings: ReadonlyArray<{ id: number; message: string | undefined; owned: boolean }> = [];
  let seq = 0;
  let snapshot: CapyDialogSnapshot = { dialog: null, loading: null };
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

  const enqueue = (request: CapyDialogRequest, resolve: (confirmed: boolean) => void) => {
    queue = [...queue, { request, resolve }];
    // Como SweetAlert, abrir un diálogo reemplaza a las cargas abiertas con `capyLoading()`: el patrón
    // `capyLoading(); api().then(() => capyAlert(…))` no deja ninguna detrás. Las de `run` siguen (ocultas
    // mientras haya un diálogo): `capyLoading.run(async () => { if (await capyConfirm(…)) await save(); })`.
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

  const settle: CapyDialogStore["settle"] = (id, confirmed) => {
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

  const open = (message: string | undefined, owned: boolean): CapyLoadingHandle => {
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

  const loading: CapyDialogStore["loading"] = (message) => open(message, false);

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

/** Store global que usan `capyConfirm`/`capyAlert`/`capyLoading` y `CapyDialogHost`. */
export const dialogStore = createDialogStore();

/** Confirmación imperativa: `if (await capyConfirm({ title: "¿Eliminar?" })) …`. */
export const capyConfirm = (options: CapyConfirmOptions): Promise<boolean> => dialogStore.confirm(options);

/** Aviso imperativo con un solo botón: `await capyAlert({ title: "Guardado", variant: "success" })`. */
export const capyAlert = (options: CapyAlertOptions): Promise<void> => dialogStore.alert(options);

/**
 * Cierra todo: resuelve los diálogos en cola como cerrados (`capyConfirm` → `false`,
 * `capyAlert` → `undefined`) y cierra todas las cargas abiertas.
 */
export const capyCloseDialogs = (): void => dialogStore.closeAll();

/**
 * Texto a mostrar por el rechazo de un `onConfirm`: `error.message` o el string rechazado; `null`
 * para cualquier otro valor o un texto vacío (el host usa el label `confirm.error`). Nunca lanza.
 */
export const confirmErrorMessage = (error: unknown): string | null => {
  const text = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return typeof text === "string" && text !== "" ? text : null;
};

/**
 * Carga bloqueante imperativa: `const h = capyLoading("Guardando…"); … h.close()`, o
 * `await capyLoading.run(guardar(), "Guardando…")`, que cierra en el `finally`.
 */
export const capyLoading = Object.assign(
  (message?: string): CapyLoadingHandle => dialogStore.loading(message),
  {
    run: <T>(task: CapyLoadingTask<T>, message?: string): Promise<T> => dialogStore.run(task, message)
  }
);
