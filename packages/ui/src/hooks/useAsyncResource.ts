import { useRef } from "react";
import { depsChanged } from "./asyncResourceLogic";
import { useAsyncLoader, type AsyncLoaderContext } from "./useAsyncLoader";

export type { AsyncLoaderContext as KapiAsyncResourceContext } from "./useAsyncLoader";

export type UseAsyncResourceOptions = {
  /** Sólo pide mientras es `true`; al pasar a `false` aborta lo que esté en vuelo. @default true */
  enabled?: boolean | undefined;
  /**
   * Al cambiar las dependencias, sigue mostrando lo anterior mientras llega lo nuevo, en vez de
   * vaciar. Es lo que evita el parpadeo a blanco al pasar de página. @default false
   */
  keepPreviousData?: boolean | undefined;
};

export type UseAsyncResourceResult<T> = {
  /** Lo último que llegó bien, o `undefined` si todavía no llegó nada (o hubo error). */
  data: T | undefined;
  /** `true` si el pedido vigente falló. */
  error: boolean;
  /** `true` mientras se espera el pedido de las dependencias actuales. */
  loading: boolean;
  /** Aborta lo que esté en vuelo y vuelve a pedir, aunque las dependencias no hayan cambiado. */
  reload: () => void;
};

/**
 * Carga un dato cuando cambian sus dependencias, con `AbortSignal` y sin carreras.
 *
 * **Sólo el pedido vigente escribe.** Es lo único que importa de verdad acá y lo que casi nadie
 * implementa bien a mano: si cambiás de id y la respuesta del id viejo llega DESPUÉS que la del
 * nuevo, el estado se queda con el dato equivocado. Acá la respuesta vieja se descarta y su señal
 * ya fue abortada, al cambiar las dependencias, al deshabilitar y al desmontar.
 *
 * **No es un motor nuevo**: por debajo es el mismo `useAsyncLoader` que usan `KapiSelect`,
 * `KapiAutocomplete` y `KapiFacetedSearch`. Dos implementaciones de la misma carrera serían dos
 * lugares donde arreglar el mismo bug.
 *
 * ```tsx
 * const { data, loading, error, reload } = useAsyncResource(
 *   ({ signal }) => fetch(`/api/tramites/${id}`, { signal }).then((r) => r.json()),
 *   [id]
 * );
 * ```
 *
 * Las dependencias se comparan por identidad (`Object.is`), igual que en `useEffect`: una función
 * o un objeto inline cambian en cada render y re-dispararían la carga. `fetcher`, en cambio, se lee
 * siempre el último y NO participa, así que puede ir inline sin envolverlo en `useCallback`.
 */
export const useAsyncResource = <T>(
  fetcher: ((context: AsyncLoaderContext) => Promise<T>) | undefined,
  deps: readonly unknown[],
  { enabled = true, keepPreviousData = false }: UseAsyncResourceOptions = {}
): UseAsyncResourceResult<T> => {
  /* La clave es un CONTADOR que sube cuando las dependencias cambian, no una serialización de
     ellas: así un `Date`, un `Map` o un objeto sobreviven, y la comparación es la misma que el
     consumidor ya conoce de `useEffect`. */
  const version = useRef(0);
  const previas = useRef<readonly unknown[] | null>(null);
  if (depsChanged(previas.current, deps)) {
    previas.current = deps;
    version.current += 1;
  }

  const { result, last, loading, reload } = useAsyncLoader<T>({
    query: String(version.current),
    enabled,
    load: fetcher === undefined ? undefined : (_q, context) => fetcher(context),
    // Sin debounce: esto no se dispara tecleando, se dispara cuando cambia una dependencia.
    delay: 0,
    revalidate: keepPreviousData
  });

  const vigente = keepPreviousData ? (result ?? last) : result;
  return {
    data: vigente?.error === true ? undefined : vigente?.data,
    error: result?.error === true,
    loading,
    reload
  };
};
