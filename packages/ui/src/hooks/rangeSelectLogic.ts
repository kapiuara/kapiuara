/**
 * Selección por tramo (Shift + click, Shift + flechas), pura y sin DOM. La usan las filas de
 * `KapiTable`, `KapiChecklist` y `KapiSelect` múltiple; cualquier lista tildable la puede sumar con
 * `useRangeSelect`.
 */

/**
 * Tramo inclusivo de `ids` entre `anchorId` y `targetId` (sin importar el orden).
 * Devuelve `[]` si alguno de los dos no está en `ids`.
 */
export const rangeBetween = <K>(ids: ReadonlyArray<K>, anchorId: K, targetId: K): K[] => {
  const a = ids.indexOf(anchorId);
  const b = ids.indexOf(targetId);
  if (a === -1 || b === -1) return [];
  return ids.slice(Math.min(a, b), Math.max(a, b) + 1);
};

/** Suma (`select`) o quita el tramo `rangeIds` de la selección, sin mutar. Respeta los ids fuera del tramo. */
export const applyRangeSelection = <K>(
  selected: ReadonlySet<K>,
  rangeIds: ReadonlyArray<K>,
  select: boolean
): Set<K> => {
  const next = new Set(selected);
  rangeIds.forEach((id) => (select ? next.add(id) : next.delete(id)));
  return next;
};

/** Entrada de `toggleWithRange`. */
export type KapiRangeToggleInput<K> = {
  /** Selección actual (no se muta). */
  selected: ReadonlySet<K>;
  /** Ids en el orden en que se ven (el tramo se arma sobre este orden). */
  ids: ReadonlyArray<K>;
  /** Último id alternado sin Shift (`null` si todavía no hay). */
  anchor: K | null;
  /** Id clickeado o activado. */
  target: K;
  /** Si la tecla Shift estaba apretada. */
  shift: boolean;
  /** Ids que se pueden marcar; los demás quedan como estaban. Por defecto, todos. */
  isSelectable?: ((id: K) => boolean) | undefined;
};

/** Resultado de `toggleWithRange`: la selección nueva y el ancla que hay que recordar. */
export type KapiRangeToggleResult<K> = { selected: Set<K>; anchor: K | null };

/**
 * Alterna `target`. Con Shift y un ancla válida, el tramo ancla → destino toma el estado nuevo del
 * destino (si estaba sin marcar, se marca todo el tramo; si estaba marcado, se desmarca) y el ancla
 * se conserva, así un segundo Shift + click corrige el tramo. Sin Shift, el destino pasa a ser el ancla.
 */
export const toggleWithRange = <K>({
  selected,
  ids,
  anchor,
  target,
  shift,
  isSelectable
}: KapiRangeToggleInput<K>): KapiRangeToggleResult<K> => {
  const select = !selected.has(target);
  if (shift && anchor !== null && anchor !== target) {
    const range = rangeBetween(ids, anchor, target);
    if (range.length > 0) {
      const eligible = isSelectable ? range.filter(isSelectable) : range;
      return { selected: applyRangeSelection(selected, eligible, select), anchor };
    }
  }
  if (isSelectable && !isSelectable(target)) return { selected: new Set(selected), anchor };
  return { selected: applyRangeSelection(selected, [target], select), anchor: target };
};

/** Entrada de `extendRange`. */
export type KapiRangeExtendInput<K> = Omit<KapiRangeToggleInput<K>, "shift" | "anchor"> & { anchor: K };

/**
 * Marca el tramo ancla → destino sin tocar el resto (Shift + flechas: la selección crece con el foco).
 * Si falta un extremo devuelve una copia sin cambios.
 */
export const extendRange = <K>({
  selected,
  ids,
  anchor,
  target,
  isSelectable
}: KapiRangeExtendInput<K>): Set<K> => {
  const range = rangeBetween(ids, anchor, target);
  return applyRangeSelection(selected, isSelectable ? range.filter(isSelectable) : range, true);
};
