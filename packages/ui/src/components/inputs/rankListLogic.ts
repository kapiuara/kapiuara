/* Orden de preferencia de `KapiRankList`, sin DOM. */

/**
 * Mueve el ítem de `from` a `to` (el índice final, ya sin el ítem en su lugar viejo). `to` se acota
 * a los extremos; un movimiento que no cambia nada, o un `from` fuera de rango, devuelve la MISMA
 * lista, así el que llama distingue «no pasó nada» por identidad.
 */
export const moveItem = <Id extends string>(ids: readonly Id[], from: number, to: number): readonly Id[] => {
  if (!Number.isInteger(from) || from < 0 || from >= ids.length) return ids;
  const target = Math.max(0, Math.min(ids.length - 1, Math.trunc(to)));
  if (target === from) return ids;
  const next = [...ids];
  const [moved] = next.splice(from, 1);
  next.splice(target, 0, moved as Id);
  return next;
};

/**
 * El orden que se dibuja: los ids de `value` que existen en las opciones (sin repetir), y después
 * las opciones que `value` no nombra, en su orden original. Con `value` vacío es el orden dado.
 */
export const orderedIds = <Id extends string>(optionIds: readonly Id[], value: readonly Id[]): Id[] => {
  const known = new Set<string>(optionIds);
  const seen = new Set<string>();
  const order: Id[] = [];
  for (const id of [...value, ...optionIds]) {
    if (!known.has(id) || seen.has(id)) continue;
    seen.add(id);
    order.push(id);
  }
  return order;
};

/**
 * Los ids que cuentan como respuesta: todos, o los primeros `max` cuando hay un top-N. Un `max` que
 * no es un entero positivo no recorta nada.
 */
export const rankedIds = <Id extends string>(value: readonly Id[], max?: number | undefined): Id[] =>
  max !== undefined && Number.isInteger(max) && max > 0 ? value.slice(0, max) : [...value];

/** Lo que se anuncia de un ítem: su posición (desde 1), sobre cuántos, y si quedó dentro del top-N. */
export type KapiRankPosition = {
  /** Posición del ítem, desde 1. */
  position: number;
  /** Cuántos lugares cuentan: el top-N si hay `max`, o todos. */
  total: number;
  /** `false` cuando el ítem quedó debajo del top-N. */
  ranked: boolean;
};

/** Posición de `id` para el anuncio, o `null` si no está en la lista. */
export const rankPosition = <Id extends string>(
  ids: readonly Id[],
  id: NoInfer<Id>,
  max?: number | undefined
): KapiRankPosition | null => {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  const total = rankedIds(ids, max).length;
  return { position: index + 1, total, ranked: index < total };
};

/** A qué índice lleva una tecla sobre el asa (flechas, Inicio, Fin), o `null` si la tecla no mueve. */
export const moveTarget = (key: string, index: number, length: number): number | null => {
  if (key === "ArrowUp") return Math.max(0, index - 1);
  if (key === "ArrowDown") return Math.min(length - 1, index + 1);
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  return null;
};

/**
 * Dónde cae lo que se arrastra en una lista vertical: antes del primer ítem cuyo punto medio queda
 * debajo del puntero; sin ninguno, al final. `boxes` son los demás ítems, sin el arrastrado.
 */
export const rankDropIndex = (boxes: readonly { top: number; bottom: number }[], y: number): number => {
  const at = boxes.findIndex((box) => y < (box.top + box.bottom) / 2);
  return at < 0 ? boxes.length : at;
};
