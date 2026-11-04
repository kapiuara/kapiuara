import { useMemo, useRef } from "react";
import { extendRange, toggleWithRange, type KapiRangeToggleInput } from "./rangeSelectLogic";

/** Lo que devuelve `useRangeSelect`. */
export type UseRangeSelectResult<K> = {
  /** Alterna `target` (con `shift`, el tramo desde el ancla) y devuelve la selección nueva. */
  toggle: (input: Omit<KapiRangeToggleInput<K>, "anchor">) => Set<K>;
  /** Marca el tramo ancla → `target` (Shift + flechas). Sin ancla, el ancla pasa a ser `from`. */
  extend: (
    input: Omit<KapiRangeToggleInput<K>, "anchor" | "shift"> & {
      /** Elemento activo antes de moverse; ancla si todavía no había. */
      from: K;
    }
  ) => Set<K>;
  /** Ancla actual (`null` si no hay). */
  anchor: () => K | null;
  /** Fija o borra el ancla (al cambiar los datos, al limpiar la selección…). */
  setAnchor: (anchor: K | null) => void;
};

/**
 * Recuerda el ancla de una lista tildable para que Shift + click y Shift + flechas marquen un tramo.
 * La lógica es la de `toggleWithRange` / `extendRange`; el hook solo guarda el ancla entre eventos.
 *
 * @example
 * const range = useRangeSelect<string>();
 * onClick={(e) => setSelected(range.toggle({ selected, ids, target: id, shift: e.shiftKey }))}
 */
export const useRangeSelect = <K>(): UseRangeSelectResult<K> => {
  const anchorRef = useRef<K | null>(null);
  return useMemo<UseRangeSelectResult<K>>(
    () => ({
      toggle: (input) => {
        const result = toggleWithRange({ ...input, anchor: anchorRef.current });
        anchorRef.current = result.anchor;
        return result.selected;
      },
      extend: ({ from, ...input }) => {
        if (anchorRef.current === null || !input.ids.includes(anchorRef.current)) anchorRef.current = from;
        return extendRange({ ...input, anchor: anchorRef.current });
      },
      anchor: () => anchorRef.current,
      setAnchor: (anchor) => {
        anchorRef.current = anchor;
      }
    }),
    []
  );
};
