import { useMemo, useState } from "react";
import { useAsyncLoader } from "../../hooks/useAsyncLoader";
import {
  filterOptions,
  selectedOptions,
  type KapiSelectEntry,
  type KapiSelectOption,
  type KapiSelectValueInput
} from "./selectLogic";
import { mergeKnownOptions, selectedFromKnown, type KapiKnownOptions } from "./asyncSelectLogic";

export type UseSelectSourceOptions<T> = {
  options: readonly KapiSelectEntry<T>[];
  loadOptions:
    ((query: string, context: { signal: AbortSignal }) => Promise<readonly KapiSelectEntry<T>[]>) | undefined;
  loadDelay: number;
  reloadKey: unknown;
  /** Con `onCreate` también se recuerdan las opciones conocidas (la creada no está en `options`). */
  creatable: boolean;
  searchable: boolean;
  query: string;
  /** Menú visible: solo se carga con el menú abierto, y cerrarlo aborta y olvida los errores. */
  open: boolean;
  /** Valor actual ya normalizado. */
  current: KapiSelectValueInput;
  /** Llegó una carga para `query` (el select fija la opción activa). */
  onLoaded: (entries: readonly KapiSelectEntry<T>[], query: string) => void;
};

export type UseSelectSourceResult<T> = {
  isAsync: boolean;
  /** Lo que muestra el menú: el filtro local o lo cargado para la búsqueda actual. */
  filtered: readonly KapiSelectEntry<T>[];
  /** Opciones del valor actual, con label aunque ya no estén en la lista. */
  selected: KapiSelectOption<T>[];
  /** Esperando la carga de la búsqueda actual. */
  asyncLoading: boolean;
  /** La carga de la búsqueda actual falló. */
  loadError: boolean;
  /** Suma opciones a las conocidas (la que acaba de crear `onCreate`). */
  remember: (entries: readonly KapiSelectEntry<T>[]) => void;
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
  const asyncLoad = useAsyncLoader<readonly KapiSelectEntry<T>[]>({
    query: trimmed,
    enabled: needsLoad && open,
    load: loadOptions,
    delay: loadDelay,
    reloadKey,
    onLoaded: (entries, loadedQuery) => {
      setCache((prev) => mergeKnownOptions(prev, entries));
      onLoaded(entries, loadedQuery);
    }
  });
  const asyncResult = asyncLoad.result;
  const hasResult = asyncResult !== null;
  const asyncLoading = needsLoad && open && !hasResult;
  const loadError = needsLoad && hasResult && asyncResult.error;

  const selected = useMemo(
    () => (tracksKnown ? selectedFromKnown(cache, current) : selectedOptions(options, current)),
    [tracksKnown, cache, options, current]
  );
  const filtered = useMemo(() => {
    if (needsLoad) return asyncResult?.data ?? [];
    if (isAsync) return options;
    return searchable ? filterOptions(options, query) : options;
  }, [needsLoad, asyncResult, isAsync, options, searchable, query]);

  const remember = (entries: readonly KapiSelectEntry<T>[]) =>
    setCache((prev) => mergeKnownOptions(prev, entries));

  return { isAsync, filtered, selected, asyncLoading, loadError, remember };
};
