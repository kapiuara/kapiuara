// Lógica pura de CapyAccordion (sin React): se testea acá, no en el markup.

/** Deja los ids válidos para el modo: `single` conserva sólo el primero; multi quita duplicados. */
export const normalizeOpenIds = (ids: ReadonlyArray<string>, single: boolean): string[] =>
  single ? ids.slice(0, 1) : Array.from(new Set(ids));

/** Alterna un ítem sin mutar. En `single`, abrir uno cierra el resto. */
export const toggleOpenId = (open: ReadonlyArray<string>, id: string, single: boolean): string[] => {
  if (open.includes(id)) return open.filter((x) => x !== id);
  return single ? [id] : [...open, id];
};
