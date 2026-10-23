// Claves de localStorage con namespace (lógica pura). Todas las preferencias del design system viven
// como `${namespace}:${nombre}` (default `kapiuara:theme`, `kapiuara:tour-seen`…): dos apps del design system en el
// mismo origen pueden aislarse pasando su propio namespace. Las claves viejas sin prefijo
// (`v2_*`) se migran una sola vez en la primera lectura.

/** Namespace por defecto de las claves del design system. */
export const DEFAULT_STORAGE_NAMESPACE = "kapiuara";

/** Lo mínimo de `Storage` que se usa (inyectable para testear). */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** `${namespace}:${name}`; sin namespace (o vacío) usa `kapiuara`. */
export const storageKey = (namespace: string | undefined, name: string): string =>
  `${namespace || DEFAULT_STORAGE_NAMESPACE}:${name}`;

/** `localStorage` si existe y se puede acceder (SSR o modo privado estricto → `null`). */
export const defaultStorage = (): StorageLike | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

/**
 * Migra una clave vieja a la nueva: si hay valor legacy y la nueva está vacía, lo copia; en
 * cualquier caso borra la legacy (la nueva manda). Nunca tira: el storage puede fallar.
 */
export const migrateLegacy = (storage: StorageLike | null, legacyKey: string, newKey: string): void => {
  if (!storage || legacyKey === newKey) return;
  try {
    const legacy = storage.getItem(legacyKey);
    if (legacy === null) return;
    if (storage.getItem(newKey) === null) storage.setItem(newKey, legacy);
    storage.removeItem(legacyKey);
  } catch {
    /* sin storage: no hay nada que migrar */
  }
};

/** Lee `key` migrando antes `legacyKey` (si se pasa). `null` si no hay valor o falla el storage. */
export const readWithLegacy = (
  storage: StorageLike | null,
  key: string,
  legacyKey?: string
): string | null => {
  if (!storage) return null;
  if (legacyKey) migrateLegacy(storage, legacyKey, key);
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};
