import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { readStored, serializeStored, type PersistentDiscardReason } from "./persistentStateLogic";
import { storageKey } from "./storageLogic";
import { useHydrated } from "./useHydrated";

export type PersistentStateOptions<T = unknown> = {
  /**
   * Huella del esquema guardado (un número o un texto, p. ej. el id de la versión de un formulario);
   * si la guardada no coincide se descarta lo guardado. Default 1.
   */
  version?: number | string | undefined;
  /**
   * Namespace de la clave: con él se guarda en `${namespace}:${key}` (como las claves del design system,
   * p. ej. `kapi:theme`), así dos apps en el mismo origen no se pisan. Sin él la clave queda tal
   * cual (compatible con lo guardado antes).
   */
  namespace?: string | undefined;
  /**
   * Edad máxima de lo guardado, en ms, contada desde el último cambio (montar no la renueva): al leer
   * algo más viejo se descarta. Con esta opción el valor se guarda con su marca de tiempo; algo
   * guardado antes, sin marca, sigue valiendo y empieza a contar desde esa primera lectura. Sin ella
   * nada vence y el formato guardado es el de siempre.
   */
  maxAge?: number | undefined;
  /** Reloj en ms para medir `maxAge` (tests y capturas). @default Date.now */
  now?: (() => number) | undefined;
  /**
   * Comprueba la forma de lo guardado (puede ser un type guard). Si devuelve `false` el valor se
   * descarta y nunca se devuelve. No se aplica al valor inicial ni a lo que escribe la app.
   */
  validate?: ((value: unknown) => value is T) | ((value: unknown) => boolean) | undefined;
  /**
   * Avisa que lo guardado se descartó al leerlo y por qué: `expired` (venció), `version` (otra huella),
   * `invalid` (no pasó `validate`) o `parse` (no se pudo leer). Se llama después del render, una vez
   * por descarte; una clave vacía no avisa.
   */
  onDiscard?: ((reason: PersistentDiscardReason) => void) | undefined;
};

/* Lo que dibuja el servidor (y la pasada de hidratación): el valor inicial, sin storage. */
const SERVER = Symbol("server");

/* Qué se cargó de una fuente: su marca de tiempo (si la tenía) y el descarte pendiente de avisar. */
type LoadMeta = {
  source: string | null | typeof SERVER;
  savedAt: number | null;
  discard: PersistentDiscardReason | null;
};

const removeStored = (key: string) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // storage bloqueado: no hay nada que borrar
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
  options?: PersistentStateOptions<NoInfer<T>>
): [T, Dispatch<SetStateAction<T>>, { clear: () => void }] => {
  const version = options?.version ?? 1;
  const namespace = options?.namespace;
  const maxAge = options?.maxAge;
  const validate = options?.validate;
  const nowRef = useRef(options?.now ?? Date.now);
  nowRef.current = options?.now ?? Date.now;
  const onDiscardRef = useRef(options?.onDiscard);
  onDiscardRef.current = options?.onDiscard;
  const key = rawKey === null || !namespace ? rawKey : storageKey(namespace, rawKey);
  const hydrated = useHydrated();
  // De dónde sale `value`: la clave (en el navegador) o el servidor. En SSR y al hidratar se usa el
  // valor inicial, así el HTML coincide; después de hidratar se lee lo guardado. En una app sólo de
  // cliente `hydrated` ya es `true` en el primer render: se lee el storage de entrada, como siempre.
  const source = hydrated ? key : SERVER;
  const metaRef = useRef<LoadMeta>({ source: SERVER, savedAt: null, discard: null });
  // Leer no escribe ni avisa: el descarte queda anotado y el efecto de abajo borra la clave y llama a
  // `onDiscard` después del render (la app suele responder con un aviso, que es un cambio de estado).
  const load = (from: string | null | typeof SERVER): T => {
    const meta: LoadMeta = { source: from, savedAt: null, discard: null };
    metaRef.current = meta;
    if (from === null || from === SERVER || typeof window === "undefined") return initialValue;
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(from);
    } catch {
      return initialValue;
    }
    const read = readStored<T>(raw, {
      version,
      maxAge,
      now: maxAge === undefined ? 0 : nowRef.current(),
      validate
    });
    if (read.status === "ok") {
      meta.savedAt = read.savedAt;
      return read.data;
    }
    if (read.status === "discard") meta.discard = read.reason;
    return initialValue;
  };
  const [value, setValue] = useState<T>(() => load(source));
  // Fuente cuyo valor está cargado en `value`. Se relee en el render (no en un efecto) para que el
  // efecto de escritura nunca guarde el valor viejo en la clave nueva ni el inicial sobre lo guardado.
  const [loaded, setLoaded] = useState(source);
  if (loaded !== source) {
    setLoaded(source);
    setValue(load(source));
  }

  // Descarte: se borra la clave y se avisa. Va antes del efecto de escritura, que después guarda el
  // valor inicial como en cualquier clave vacía. Sin dependencias: mira la anotación de cada render.
  useEffect(() => {
    const meta = metaRef.current;
    if (meta.discard === null || key === null || meta.source !== key) return;
    const reason = meta.discard;
    meta.discard = null;
    removeStored(key);
    onDiscardRef.current?.(reason);
  });

  useEffect(() => {
    if (key === null || !hydrated || typeof window === "undefined") return;
    // La marca es la del último cambio: lo que se leyó conserva la suya, y sólo un valor nuevo (o uno
    // que no la traía) se marca ahora. Sin `maxAge` no se escribe marca: el formato es el de siempre.
    let savedAt: number | undefined;
    if (maxAge !== undefined) {
      const meta = metaRef.current;
      savedAt = meta.source === key && meta.savedAt !== null ? meta.savedAt : nowRef.current();
      metaRef.current = { ...meta, source: key, savedAt };
    }
    try {
      window.localStorage.setItem(key, serializeStored(value, version, savedAt));
    } catch {
      // storage bloqueado o lleno: seguimos en memoria
    }
  }, [key, value, version, hydrated, maxAge]);

  // Un cambio de la app renueva la marca de tiempo. Identidad estable, como el setter de `useState`.
  const set = useCallback<Dispatch<SetStateAction<T>>>((action) => {
    metaRef.current.savedAt = null;
    setValue(action);
  }, []);

  const clear = useCallback(() => {
    if (key !== null && typeof window !== "undefined") removeStored(key);
    set(initialValue);
    // initialValue se toma del render actual a propósito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, set, { clear }];
};
