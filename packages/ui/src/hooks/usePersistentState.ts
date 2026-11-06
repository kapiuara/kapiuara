import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { parseStored, serializeStored } from "./persistentStateLogic";
import { storageKey } from "./storageLogic";
import { useHydrated } from "./useHydrated";

export type PersistentStateOptions = {
  /** Versión del esquema guardado; si no coincide se descarta lo guardado. Default 1. */
  version?: number | undefined;
  /**
   * Namespace de la clave: con él se guarda en `${namespace}:${key}` (como las claves del design system,
   * p. ej. `kapi:theme`), así dos apps en el mismo origen no se pisan. Sin él la clave queda tal
   * cual (compatible con lo guardado antes).
   */
  namespace?: string | undefined;
};

/* Lo que dibuja el servidor (y la pasada de hidratación): el valor inicial, sin storage. */
const SERVER = Symbol("server");

const readStorage = <T>(key: string, version: number, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    return parseStored(window.localStorage.getItem(key), version, fallback);
  } catch {
    return fallback;
  }
};

/**
 * Estado persistido en localStorage (seguro en SSR y con storage bloqueado).
 * Con `key = null` es estado en memoria puro, sin tocar el storage. Con `options.namespace` la
 * clave real es `${namespace}:${key}`.
 */
export const usePersistentState = <T>(
  rawKey: string | null,
  initialValue: T,
  options?: PersistentStateOptions
): [T, Dispatch<SetStateAction<T>>, { clear: () => void }] => {
  const version = options?.version ?? 1;
  const namespace = options?.namespace;
  const key = rawKey === null || !namespace ? rawKey : storageKey(namespace, rawKey);
  const hydrated = useHydrated();
  // De dónde sale `value`: la clave (en el navegador) o el servidor. En SSR y al hidratar se usa el
  // valor inicial, así el HTML coincide; después de hidratar se lee lo guardado. En una app sólo de
  // cliente `hydrated` ya es `true` en el primer render: se lee el storage de entrada, como siempre.
  const source = hydrated ? key : SERVER;
  const load = (from: string | null | typeof SERVER): T =>
    from === null || from === SERVER ? initialValue : readStorage(from, version, initialValue);
  const [value, setValue] = useState<T>(() => load(source));
  // Fuente cuyo valor está cargado en `value`. Se relee en el render (no en un efecto) para que el
  // efecto de escritura nunca guarde el valor viejo en la clave nueva ni el inicial sobre lo guardado.
  const [loaded, setLoaded] = useState(source);
  if (loaded !== source) {
    setLoaded(source);
    setValue(load(source));
  }

  useEffect(() => {
    if (key === null || !hydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, serializeStored(value, version));
    } catch {
      // storage bloqueado o lleno: seguimos en memoria
    }
  }, [key, value, version, hydrated]);

  const clear = useCallback(() => {
    if (key !== null && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignorar
      }
    }
    setValue(initialValue);
    // initialValue se toma del render actual a propósito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, setValue, { clear }];
};
