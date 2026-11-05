import { useEffect, useMemo, useRef, useState } from "react";
import {
  filterOptions,
  selectedOptions,
  type KapiSelectEntry,
  type KapiSelectOption,
  type KapiSelectValue
} from "./selectLogic";
import {
  createLoadSequencer,
  mergeKnownOptions,
  selectedFromKnown,
  type KapiKnownOptions
} from "./asyncSelectLogic";

/** Resultado de la última carga async: para qué búsqueda y si falló. */
type AsyncResult<T> = { query: string; entries: KapiSelectEntry<T>[]; error: boolean };

export type UseSelectSourceOptions<T> = {
  options: KapiSelectEntry<T>[];
  loadOptions:
    ((query: string, context: { signal: AbortSignal }) => Promise<KapiSelectEntry<T>[]>) | undefined;
  loadDelay: number;
  reloadKey: unknown;
  /** Con `onCreate` también se recuerdan las opciones conocidas (la creada no está en `options`). */
  creatable: boolean;
  searchable: boolean;
  query: string;
  /** Menú visible: solo se carga con el menú abierto, y cerrarlo aborta y olvida los errores. */
  open: boolean;
  /** Valor actual ya normalizado. */
  current: KapiSelectValue;
  /** Llegó una carga para `query` (el select fija la opción activa). */
  onLoaded: (entries: KapiSelectEntry<T>[], query: string) => void;
};

export type UseSelectSourceResult<T> = {
  isAsync: boolean;
  /** Lo que muestra el menú: el filtro local o lo cargado para la búsqueda actual. */
  filtered: KapiSelectEntry<T>[];
  /** Opciones del valor actual, con label aunque ya no estén en la lista. */
  selected: KapiSelectOption<T>[];
  /** Esperando la carga de la búsqueda actual. */
  asyncLoading: boolean;
  /** La carga de la búsqueda actual falló. */
  loadError: boolean;
  /** Suma opciones a las conocidas (la que acaba de crear `onCreate`). */
  remember: (entries: KapiSelectEntry<T>[]) => void;
};

/**
 * De dónde salen las opciones del select: `options` estáticas con filtro local, o `loadOptions` con
 * debounce (solo el último pedido escribe; los viejos se abortan). En modo async o creatable lleva
 * una caché de opciones conocidas, así el label del valor sobrevive aunque la opción ya no esté en
 * la lista. `reloadKey` nuevo tira lo cargado y vuelve a pedir.
 */
export const useSelectSource = <T>({
  options,
  loadOptions,
  loadDelay,
  reloadKey,
  creatable,
  searchable,
  query,
  open,
  current,
  onLoaded
}: UseSelectSourceOptions<T>): UseSelectSourceResult<T> => {
  const isAsync = loadOptions !== undefined;
  const trimmed = query.trim();

  // `options` entra por un solo camino: al cambiar de referencia se suma durante el render (patrón de
  // estado derivado de React), así el primer render ya tiene sus labels y no hace falta un efecto.
  const tracksKnown = isAsync || creatable;
  const [cache, setCache] = useState<KapiKnownOptions<T>>(() =>
    tracksKnown ? mergeKnownOptions(new Map(), options) : new Map()
  );
  const [seenOptions, setSeenOptions] = useState(options);
  if (tracksKnown && seenOptions !== options) {
    setSeenOptions(options);
    setCache((prev) => mergeKnownOptions(prev, options));
  }

  // Búsqueda vacía con `options` → se muestran tal cual; si no, se carga. Los resultados quedan
  // asociados a su búsqueda: una identidad nueva de `loadOptions` no los invalida (con funciones
  // inline recargaría en cada render).
  const needsLoad = isAsync && (trimmed !== "" || options.length === 0);
  const [sequencer] = useState(createLoadSequencer);
  const [asyncResult, setAsyncResult] = useState<AsyncResult<T> | null>(null);
  const lastReload = useRef(reloadKey);
  useEffect(() => {
    if (Object.is(lastReload.current, reloadKey)) return;
    lastReload.current = reloadKey;
    sequencer.cancel();
    setAsyncResult(null);
  }, [reloadKey, sequencer]);
  const hasResult = asyncResult?.query === trimmed;
  const asyncLoading = needsLoad && open && !hasResult;
  const loadError = needsLoad && hasResult && asyncResult.error;

  // Últimos callbacks, sin re-disparar la carga cuando el padre pasa funciones inline.
  const latest = useRef({ loadOptions, onLoaded });
  useEffect(() => {
    latest.current = { loadOptions, onLoaded };
  });

  useEffect(() => {
    if (!needsLoad || !open || hasResult) return;
    const timer = setTimeout(() => {
      const load = latest.current.loadOptions;
      if (!load) return;
      const request = sequencer.start();
      let pending: Promise<KapiSelectEntry<T>[]>;
      try {
        pending = load(trimmed, { signal: request.signal });
      } catch (error) {
        // Un throw sincrónico se trata como un rechazo (si no, escaparía del timer).
        pending = Promise.reject(error);
      }
      pending.then(
        (entries) => {
          if (!request.isCurrent()) return;
          setCache((prev) => mergeKnownOptions(prev, entries));
          setAsyncResult({ query: trimmed, entries, error: false });
          latest.current.onLoaded(entries, trimmed);
        },
        () => {
          if (request.isCurrent()) setAsyncResult({ query: trimmed, entries: [], error: true });
        }
      );
    }, loadDelay);
    return () => clearTimeout(timer);
  }, [needsLoad, open, hasResult, trimmed, loadDelay, sequencer]);

  // Al cerrar o desmontar se aborta el pedido en curso; al cerrar se olvida un error (reabrir reintenta).
  useEffect(() => {
    if (!open) {
      sequencer.cancel();
      setAsyncResult((prev) => (prev?.error ? null : prev));
    }
    return () => sequencer.cancel();
  }, [open, sequencer]);

  const selected = useMemo(
    () => (tracksKnown ? selectedFromKnown(cache, current) : selectedOptions(options, current)),
    [tracksKnown, cache, options, current]
  );
  const filtered = useMemo(() => {
    if (needsLoad) return hasResult ? asyncResult.entries : [];
    if (isAsync) return options;
    return searchable ? filterOptions(options, query) : options;
  }, [needsLoad, hasResult, asyncResult, isAsync, options, searchable, query]);

  const remember = (entries: KapiSelectEntry<T>[]) => setCache((prev) => mergeKnownOptions(prev, entries));

  return { isAsync, filtered, selected, asyncLoading, loadError, remember };
};
