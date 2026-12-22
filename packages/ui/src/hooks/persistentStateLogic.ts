/**
 * Forma guardada en storage: versión + dato. `t` (ms desde la época) es la marca de la última
 * modificación y sólo se escribe cuando el estado vence (`maxAge`); sin ella el sobre es el de siempre.
 */
export type Stored<T> = { v: number | string; data: T; t?: number | undefined };

/** Por qué se descartó un valor guardado: venció, es de otra versión, no pasó la validación o no se pudo leer. */
export type PersistentDiscardReason = "expired" | "version" | "invalid" | "parse";

/** Con qué se decide si un valor guardado sirve. */
export type StoredReadOptions<T> = {
  /** Huella esperada; una distinta descarta el valor (comparación estricta: `1` no es `"1"`). */
  version: number | string;
  /** Edad máxima en ms. Sin valor, nada vence y la marca de tiempo se ignora. */
  maxAge?: number | undefined;
  /** El "ahora" (ms) contra el que se mide la edad. */
  now: number;
  /** Forma esperada del dato; si devuelve `false` el valor se descarta. */
  validate?: ((value: unknown) => value is T) | ((value: unknown) => boolean) | undefined;
};

/** Resultado de leer la clave: el dato (con su marca, si la tenía), nada guardado, o un descarte con su motivo. */
export type StoredRead<T> =
  | { status: "ok"; data: T; savedAt: number | null }
  | { status: "empty" }
  | { status: "discard"; reason: PersistentDiscardReason };

/**
 * Serializa el dato junto con su versión. Sin `savedAt` el resultado es, byte por byte, el sobre de
 * siempre (`{"v":…,"data":…}`); con él se suma `t`.
 */
export const serializeStored = <T>(data: T, version: number | string, savedAt?: number): string =>
  JSON.stringify(
    (savedAt === undefined ? { v: version, data } : { v: version, data, t: savedAt }) satisfies Stored<T>
  );

/**
 * Lee un valor guardado y decide si sirve, en este orden: no se puede leer (`parse`: JSON roto o sin
 * la forma del sobre), es de otra versión (`version`), venció (`expired`) o no pasa `validate`
 * (`invalid`). Un valor sin marca de tiempo —el formato anterior a `maxAge`— no vence: sigue valiendo
 * y vuelve con `savedAt: null`, para que quien lo lee lo marque en ese momento.
 */
export const readStored = <T>(
  raw: string | null | undefined,
  options: StoredReadOptions<T>
): StoredRead<T> => {
  if (raw == null) return { status: "empty" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: "discard", reason: "parse" };
  }
  if (typeof parsed !== "object" || parsed === null) return { status: "discard", reason: "parse" };
  const obj = parsed as Record<string, unknown>;
  if (!("v" in obj) || !("data" in obj)) return { status: "discard", reason: "parse" };
  if (obj.v !== options.version) return { status: "discard", reason: "version" };
  const savedAt = typeof obj.t === "number" && Number.isFinite(obj.t) ? obj.t : null;
  if (options.maxAge !== undefined && savedAt !== null && options.now - savedAt > options.maxAge) {
    return { status: "discard", reason: "expired" };
  }
  if (options.validate && !options.validate(obj.data)) return { status: "discard", reason: "invalid" };
  return { status: "ok", data: obj.data as T, savedAt };
};

/**
 * Lee un valor guardado. Devuelve `fallback` ante cualquier problema:
 * sin dato, JSON inválido, forma incorrecta o versión distinta.
 */
export const parseStored = <T>(raw: string | null | undefined, version: number | string, fallback: T): T => {
  const read = readStored<T>(raw, { version, now: 0 });
  return read.status === "ok" ? read.data : fallback;
};
