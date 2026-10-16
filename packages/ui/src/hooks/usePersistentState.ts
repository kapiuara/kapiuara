import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { parseStored, serializeStored } from "./persistentStateLogic";

export type PersistentStateOptions = {
  /** Versión del esquema guardado; si no coincide se descarta lo guardado. Default 1. */
  version?: number;
};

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
 * Con `key = null` es estado en memoria puro, sin tocar el storage.
 */
export const usePersistentState = <T>(
  key: string | null,
  initialValue: T,
  options?: PersistentStateOptions
): [T, Dispatch<SetStateAction<T>>, { clear: () => void }] => {
  const version = options?.version ?? 1;
  const [value, setValue] = useState<T>(() =>
    key === null ? initialValue : readStorage(key, version, initialValue)
  );
  // Clave cuyo valor está cargado en `value`; evita escribir el valor viejo en la clave nueva.
  const loadedKey = useRef(key);

  useEffect(() => {
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    setValue(key === null ? initialValue : readStorage(key, version, initialValue));
    // initialValue se toma del render actual a propósito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  useEffect(() => {
    if (key === null || typeof window === "undefined") return;
    if (loadedKey.current !== key) return;
    try {
      window.localStorage.setItem(key, serializeStored(value, version));
    } catch {
      // storage bloqueado o lleno: seguimos en memoria
    }
  }, [key, value, version]);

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
