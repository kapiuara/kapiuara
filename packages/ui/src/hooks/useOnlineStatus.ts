import { useSyncExternalStore } from "react";
import {
  createOnlineStore,
  SERVER_ONLINE_STATUS,
  type OnlineStatus,
  type OnlineStore
} from "./onlineStatusLogic";

/* Un solo store por documento: todos los componentes comparten listeners y snapshot. */
let shared: OnlineStore | null = null;
const sharedStore = (): OnlineStore => (shared ??= createOnlineStore());

const subscribe = (onChange: () => void) => sharedStore().subscribe(onChange);
const getSnapshot = () => sharedStore().getSnapshot();
const getServerSnapshot = () => SERVER_ONLINE_STATUS;

/**
 * ¿Hay conexión? Sigue los eventos `online`/`offline` de la ventana. En SSR devuelve conectado.
 * `since`: instante (`Date.now()`) del último cambio observado, o `null` si no cambió.
 * Ojo: `navigator.onLine === true` sólo garantiza red local, no que el servidor responda.
 */
export const useOnlineStatus = (): OnlineStatus =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
