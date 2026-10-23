// Lógica pura de KapiuaraAccordion (sin React): se testea acá, no en el markup.

/** Deja los ids válidos para el modo: `single` conserva sólo el primero; multi quita duplicados. */
export const normalizeOpenIds = <Id extends string>(ids: ReadonlyArray<Id>, single: boolean): Id[] =>
  single ? ids.slice(0, 1) : Array.from(new Set(ids));

/** Alterna un ítem sin mutar. En `single`, abrir uno cierra el resto. */
export const toggleOpenId = <Id extends string>(open: ReadonlyArray<Id>, id: Id, single: boolean): Id[] => {
  if (open.includes(id)) return open.filter((x) => x !== id);
  return single ? [id] : [...open, id];
};
