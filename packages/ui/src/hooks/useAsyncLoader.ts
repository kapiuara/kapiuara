import { useCallback, useEffect, useRef, useState } from "react";
import { createLoadSequencer } from "../components/inputs/asyncSelectLogic";

/** Contexto que recibe cada carga: `signal` se aborta cuando el pedido queda viejo. */
export type AsyncLoaderContext = { signal: AbortSignal };

/** Lo que dejó una carga, atado a la clave que la pidió. Con `error`, `data` es `undefined`. */
export type AsyncLoaderSlot<R> = { key: string; data: R | undefined; error: boolean };

export type UseAsyncLoaderOptions<R> = {
  /** Texto que recibe el loader. */
  query: string;
  /** Identidad del resultado (para la caché y para saber si está vigente). @default query */
  key?: string | undefined;
  /** Solo carga mientras es `true`; al pasar a `false` aborta lo que está en vuelo. */
  enabled: boolean;
  /** El loader; se lee el último en cada carga, así una función inline no re-dispara nada. */
  load: ((query: string, context: AsyncLoaderContext) => Promise<R>) | undefined;
  /** Espera tras el último cambio antes de cargar, en ms. */
  delay: number;
  /** Un valor nuevo (comparado con `Object.is`) tira lo cargado y vuelve a pedir. */
  reloadKey?: unknown;
  /** Guarda los resultados buenos por clave: volver a una clave ya cargada no vuelve a pedir. @default false */
  cache?: boolean | undefined;
  /**
   * Vuelve a pedir al habilitarse o cambiar la clave aunque haya un resultado vigente, mostrando el
   * anterior mientras tanto. Con `revalidate` un error no se olvida al deshabilitar. @default false
   */
  revalidate?: boolean | undefined;
  /** Último resultado de partida (y al que se vuelve al recargar u olvidar un error). @default null */
  initial?: AsyncLoaderSlot<R> | null | undefined;
  /** Llegó la carga vigente para `query`; se usa siempre el último callback. */
  onLoaded?: ((data: R, query: string) => void) | undefined;
};

export type UseAsyncLoaderResult<R> = {
  /** Resultado de la clave actual (de la última carga o de la caché), o `null` si falta cargarla. */
  result: AsyncLoaderSlot<R> | null;
  /** Último resultado escrito, sea de la clave que sea. */
  last: AsyncLoaderSlot<R> | null;
  /** Habilitado y sin resultado para la clave actual. */
  loading: boolean;
  /** Aborta lo que está en vuelo, tira lo cargado (y la caché) y vuelve a pedir. */
  reload: () => void;
};

/**
 * Carga async con debounce, un solo motor para Select, Autocomplete y FacetedSearch: solo el pedido
 * vigente escribe (resultado, error o `loading`); el anterior se aborta al cambiar la clave, al empezar
 * otro, al deshabilitar y al desmontar. Un throw sincrónico del loader cuenta como error.
 */
export const useAsyncLoader = <R>({
  query,
  key = query,
  enabled,
  load,
  delay,
  reloadKey,
  cache = false,
  revalidate = false,
  initial = null,
  onLoaded
}: UseAsyncLoaderOptions<R>): UseAsyncLoaderResult<R> => {
  const [initialSlot] = useState(initial);
  const [slot, setSlot] = useState<AsyncLoaderSlot<R> | null>(initialSlot);
  const [store, setStore] = useState<ReadonlyMap<string, R>>(() => new Map());
  // Cada recarga sube la generación: re-arma la carga aunque no haya cambiado nada más.
  const [generation, setGeneration] = useState(0);
  const [sequencer] = useState(createLoadSequencer);

  // Últimos callbacks, sin re-disparar la carga cuando el padre pasa funciones inline.
  const latest = useRef({ load, onLoaded, cache });
  useEffect(() => {
    latest.current = { load, onLoaded, cache };
  });

  const reload = useCallback(() => {
    sequencer.cancel();
    setSlot(initialSlot);
    setStore(new Map());
    setGeneration((g) => g + 1);
  }, [sequencer, initialSlot]);

  const lastReload = useRef(reloadKey);
  useEffect(() => {
    if (Object.is(lastReload.current, reloadKey)) return;
    lastReload.current = reloadKey;
    reload();
  }, [reloadKey, reload]);

  const cached = cache && store.has(key) ? { key, data: store.get(key), error: false } : null;
  const result = slot?.key === key ? slot : cached;
  const wantsLoad = enabled && (revalidate || result === null);

  useEffect(() => {
    if (!wantsLoad) return;
    const timer = setTimeout(() => {
      const run = latest.current.load;
      if (!run) return;
      const request = sequencer.start();
      let pending: Promise<R>;
      try {
        pending = run(query, { signal: request.signal });
      } catch (error) {
        // Un throw sincrónico se trata como un rechazo (si no, escaparía del timer).
        pending = Promise.reject(error);
      }
      pending.then(
        (data) => {
          if (!request.isCurrent()) return;
          setSlot({ key, data, error: false });
          if (latest.current.cache) setStore((prev) => new Map(prev).set(key, data));
          latest.current.onLoaded?.(data, query);
        },
        () => {
          if (request.isCurrent()) setSlot({ key, data: undefined, error: true });
        }
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [wantsLoad, key, query, delay, generation, sequencer]);

  // Una clave nueva vuelve viejo lo que está en vuelo; el desmontaje también lo aborta.
  useEffect(() => () => sequencer.cancel(), [key, sequencer]);

  // Al deshabilitar se aborta; sin `revalidate` se olvida un error, así habilitar de nuevo reintenta.
  useEffect(() => {
    if (enabled) return;
    sequencer.cancel();
    if (!revalidate) setSlot((prev) => (prev?.error ? initialSlot : prev));
  }, [enabled, revalidate, sequencer, initialSlot]);

  return { result, last: slot, loading: enabled && result === null, reload };
};
