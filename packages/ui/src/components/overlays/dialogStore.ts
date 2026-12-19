import type { ReactNode } from "react";
import type { KapiConfirmInput, KapiConfirmSecondaryAction } from "./confirmInputLogic";
import type { KapiConfirmTone } from "./KapiConfirm";
import type { KapiTone } from "../tone";

/** Opciones de `kapiConfirm()` que no dependen del campo de texto. */
type ConfirmBaseOptions = {
  /** Pregunta principal (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** question (default) · danger · warning · success · info: ícono, color y label del botón. */
  tone?: KapiConfirmTone | undefined;
  /** Texto del botón de confirmar (default según `tone`). */
  confirmLabel?: string | undefined;
  /** Texto del botón de cancelar (default `labels.cancel` de `confirm`). */
  cancelLabel?: string | undefined;
  /**
   * Segunda salida, entre Cancelar y Confirmar. Su `onClick` corre con las mismas reglas que
   * `onConfirm` (espera, error adentro, reintento). Al terminar, la promesa de `kapiConfirm` da
   * `false`: `true` es sólo la acción principal, así lo que venga después de `if (await …)` no corre
   * por haber elegido la otra.
   */
  secondaryAction?: KapiConfirmSecondaryAction | undefined;
};

/** La acción de `kapiConfirm()`. Aparte para que su documentación no se repita en las dos formas. */
type ConfirmAction = {
  /**
   * Acción al confirmar. Mientras corre, su botón muestra un spinner, todos los botones
   * quedan deshabilitados y el diálogo no se cierra. Si resuelve, el diálogo se cierra y
   * la promesa de `kapiConfirm` da `true`; si rechaza, el diálogo sigue abierto con el error
   * adentro y se puede reintentar o cancelar. La promesa tiene que terminar: mientras corre no hay
   * forma de cerrar el diálogo. `kapiCloseDialogs()` lo cierra igual y resuelve `false`, pero la
   * acción ya iniciada sigue su curso. Recibe el texto de `input`, sin espacios en los extremos.
   */
  onConfirm: (value: string) => unknown | Promise<unknown>;
};

/** Con `input`, `onConfirm` es obligatorio: es el único lugar donde se entrega el texto escrito. */
type ConfirmWithInput = ConfirmAction & {
  /** Campo de texto dentro del diálogo, para pedir un motivo o una aclaración. */
  input: KapiConfirmInput;
};

type ConfirmWithoutInput = {
  /** Sin campo de texto. */
  input?: undefined;
  /** Acción al confirmar, con las mismas reglas que con `input`. Se llama sin argumentos: no hay texto. */
  onConfirm?: (() => unknown | Promise<unknown>) | undefined;
};

/** Opciones de `kapiConfirm()`: las mismas de `KapiConfirm` sin el estado de apertura. */
export type KapiConfirmOptions = ConfirmBaseOptions & (ConfirmWithInput | ConfirmWithoutInput);

/** Tonos de `kapiAlertDialog()` (subconjunto de `KapiTone`). */
export type KapiAlertDialogTone = Extract<KapiTone, "success" | "danger" | "info" | "warning">;

/** Opciones de `kapiAlertDialog()`: aviso modal con un solo botón. */
export type KapiAlertDialogOptions = {
  /** Título del aviso (nombra al diálogo). */
  title: string;
  /** Detalle bajo el título. */
  message?: ReactNode;
  /** success · danger · info (default) · warning: define ícono y color. */
  tone?: KapiAlertDialogTone | undefined;
  /** Texto del botón (default `labels.accept` de `dialog`: "Aceptar"). */
  acceptLabel?: string | undefined;
};

/** Pedido en la cola del host: uno por llamada a `kapiConfirm`/`kapiAlertDialog`. */
export type KapiDialogRequest =
  | { id: number; kind: "confirm"; options: KapiConfirmOptions }
  | { id: number; kind: "alert"; options: KapiAlertDialogOptions };

/** Estado de la capa de carga: el mensaje de la carga abierta más reciente. */
export type KapiLoadingState = { message: string | undefined };

export type KapiDialogSnapshot = {
  /** Cabeza de la cola (el diálogo visible) o `null`. */
  dialog: KapiDialogRequest | null;
  /** Capa de carga visible o `null` si no hay ninguna abierta. */
  loading: KapiLoadingState | null;
};

/** Handle de una carga abierta con `kapiLoading()`. */
export type KapiLoadingHandle = {
  /** Cambia el mensaje de esta carga. */
  update: (message: string) => void;
  /** Cierra esta carga; repetirlo no hace nada. */
  close: () => void;
};

export type KapiLoadingTask<T> = Promise<T> | (() => Promise<T>);

export type KapiDialogStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => KapiDialogSnapshot;
  /** Encola una confirmación: `true` al confirmar, `false` ante cualquier cierre. */
  confirm: (options: KapiConfirmOptions) => Promise<boolean>;
  /** Encola un aviso: se resuelve al cerrarse. */
  alert: (options: KapiAlertDialogOptions) => Promise<void>;
  /**
   * Resuelve la cabeza de la cola (si `id` coincide) y pasa al siguiente. `confirmed` es la
   * respuesta de una confirmación; en un aviso se ignora (siempre resuelve `undefined`).
   */
  settle: (id: number, confirmed: boolean) => void;
  /** Resuelve toda la cola como cerrada (confirm `false`, alert `undefined`) y cierra las cargas. */
  closeAll: () => void;
  /** Abre una carga bloqueante. Encolar un diálogo la cierra (como SweetAlert). */
  loading: (message?: string) => KapiLoadingHandle;
  /**
   * Abre una carga mientras corre `task` y la cierra al terminar (también si falla). Un diálogo
   * encolado durante la tarea la oculta en vez de cerrarla: vuelve al cerrarse el diálogo.
   */
  run: <T>(task: KapiLoadingTask<T>, message?: string) => Promise<T>;
};

type Pending = { request: KapiDialogRequest; resolve: (confirmed: boolean) => void };

/** Avisa (una vez por store) que se encoló un diálogo sin ningún host que lo muestre. */
const NO_HOST_WARNING =
  "kapiConfirm/kapiAlertDialog: no hay ningún KapiDialogHost montado. El diálogo queda en cola hasta que se monte uno.";

/**
 * Store imperativo para `useSyncExternalStore`: guarda estado mutable en un closure (cola de
 * diálogos y cargas abiertas) y emite snapshots inmutables. Sin DOM ni React: testeable.
 */
export const createDialogStore = (): KapiDialogStore => {
  let queue: readonly Pending[] = [];
  // `owned`: la abrió `run`, que la cierra al terminar su tarea; abrir un diálogo no la reemplaza.
  let loadings: ReadonlyArray<{ id: number; message: string | undefined; owned: boolean }> = [];
  let seq = 0;
  let snapshot: KapiDialogSnapshot = { dialog: null, loading: null };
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

  const enqueue = (request: KapiDialogRequest, resolve: (confirmed: boolean) => void) => {
    queue = [...queue, { request, resolve }];
    // Como SweetAlert, abrir un diálogo reemplaza a las cargas abiertas con `kapiLoading()`: el patrón
    // `kapiLoading(); api().then(() => kapiAlertDialog(…))` no deja ninguna detrás. Las de `run` siguen (ocultas
    // mientras haya un diálogo): `kapiLoading.run(async () => { if (await kapiConfirm(…)) await save(); })`.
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

  const settle: KapiDialogStore["settle"] = (id, confirmed) => {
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

  const open = (message: string | undefined, owned: boolean): KapiLoadingHandle => {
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

  const loading: KapiDialogStore["loading"] = (message) => open(message, false);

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

/** Store global que usan `kapiConfirm`/`kapiAlertDialog`/`kapiLoading` y `KapiDialogHost`. */
export const dialogStore = createDialogStore();

/** Confirmación imperativa: `if (await kapiConfirm({ title: "¿Eliminar?" })) …`. */
export const kapiConfirm = (options: KapiConfirmOptions): Promise<boolean> => dialogStore.confirm(options);

/**
 * Aviso imperativo en un diálogo modal con un solo botón:
 * `await kapiAlertDialog({ title: "Guardado", tone: "success" })`. Para un aviso en la página, `KapiAlert`.
 */
export const kapiAlertDialog = (options: KapiAlertDialogOptions): Promise<void> => dialogStore.alert(options);

/**
 * Cierra todo: resuelve los diálogos en cola como cerrados (`kapiConfirm` → `false`,
 * `kapiAlertDialog` → `undefined`) y cierra todas las cargas abiertas.
 */
export const kapiCloseDialogs = (): void => dialogStore.closeAll();

/**
 * Texto a mostrar por el rechazo de un `onConfirm`: `error.message` o el string rechazado; `null`
 * para cualquier otro valor o un texto vacío (el host usa el label `confirm.error`). Nunca lanza.
 */
export const confirmErrorMessage = (error: unknown): string | null => {
  const text = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return typeof text === "string" && text !== "" ? text : null;
};

/**
 * Carga bloqueante imperativa: `const h = kapiLoading("Guardando…"); … h.close()`, o
 * `await kapiLoading.run(guardar(), "Guardando…")`, que cierra en el `finally`.
 */
export const kapiLoading = Object.assign(
  (message?: string): KapiLoadingHandle => dialogStore.loading(message),
  {
    run: <T>(task: KapiLoadingTask<T>, message?: string): Promise<T> => dialogStore.run(task, message)
  }
);
