/** Forma guardada en storage: versión + dato. */
export type Stored<T> = { v: number; data: T };

/** Serializa el dato junto con su versión. */
export const serializeStored = <T>(data: T, version: number): string =>
  JSON.stringify({ v: version, data } satisfies Stored<T>);

/**
 * Lee un valor guardado. Devuelve `fallback` ante cualquier problema:
 * sin dato, JSON inválido, forma incorrecta o versión distinta.
 */
export const parseStored = <T>(raw: string | null | undefined, version: number, fallback: T): T => {
  if (raw == null) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const obj = parsed as Record<string, unknown>;
    if (obj.v !== version || !("data" in obj)) return fallback;
    return obj.data as T;
  } catch {
    return fallback;
  }
};
