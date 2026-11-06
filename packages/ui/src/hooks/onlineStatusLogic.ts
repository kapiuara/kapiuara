// Estado de conexión (online/offline) como store externo para `useSyncExternalStore`.

/** Conectado o no, y cuándo cambió por última vez (`Date.now()`); `null` si no cambió desde la carga. */
export type OnlineStatus = { online: boolean; since: number | null };

/** Lo mínimo de `window` que usa el store (inyectable en tests). */
export type OnlineEventTarget = {
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
};

export type OnlineStoreOptions = {
  target?: OnlineEventTarget | null | undefined;
  read?: (() => boolean) | undefined;
  now?: (() => number) | undefined;
};

export type OnlineStore = {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => OnlineStatus;
};

/** Snapshot del servidor (SSR): se asume conectado. */
export const SERVER_ONLINE_STATUS: OnlineStatus = Object.freeze({ online: true, since: null });

/** `navigator.onLine`, o `true` si no hay navigator (SSR) o no expone el dato. */
export const readOnline = (nav: { onLine?: boolean | undefined } | undefined = defaultNavigator()): boolean =>
  nav?.onLine ?? true;

function defaultNavigator(): { onLine?: boolean | undefined } | undefined {
  return typeof navigator === "undefined" ? undefined : navigator;
}

/**
 * Store de conexión: escucha `online`/`offline` en `target` (default `window`). El snapshot se
 * recalcula al leerlo y conserva la MISMA referencia mientras el valor no cambie (requisito de
 * `useSyncExternalStore`); al cambiar, guarda el instante en `since`.
 */
export const createOnlineStore = ({
  target = typeof window === "undefined" ? null : window,
  read = () => readOnline(),
  now = Date.now
}: OnlineStoreOptions = {}): OnlineStore => {
  let snapshot: OnlineStatus = { online: read(), since: null };
  return {
    subscribe: (onChange) => {
      if (!target) return () => {};
      target.addEventListener("online", onChange);
      target.addEventListener("offline", onChange);
      return () => {
        target.removeEventListener("online", onChange);
        target.removeEventListener("offline", onChange);
      };
    },
    getSnapshot: () => {
      const online = read();
      if (online !== snapshot.online) snapshot = { online, since: now() };
      return snapshot;
    }
  };
};
