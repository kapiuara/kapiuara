import { useMemo, type Ref, type RefCallback } from "react";

/**
 * Une varios refs en un callback ref (React 19): asigna el nodo a cada ref objeto y llama a cada ref
 * función. Al desmontar corre la limpieza que devolvió cada ref función o, si no devolvió ninguna,
 * lo llama con `null`; los refs objeto vuelven a `null`. Los refs ausentes se ignoran.
 */
export const mergeRefs =
  <T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> =>
  (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === "function") {
        const cleanup = ref(node);
        return typeof cleanup === "function" ? cleanup : () => void ref(null);
      }
      if (ref) {
        ref.current = node;
        return () => void (ref.current = null);
      }
      return undefined;
    });
    return () => cleanups.forEach((cleanup) => cleanup?.());
  };

/** `mergeRefs` estable entre renders mientras no cambie ninguno de los refs. */
export const useMergedRefs = <T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> =>
  // eslint-disable-next-line react-hooks/exhaustive-deps -- las dependencias son los propios refs
  useMemo(() => mergeRefs(...refs), refs);
