export type RecentEntry = {
  id: string;
  label: string;
  meta?: Record<string, unknown> | undefined;
  at: number;
};

/** Agrega al frente, deduplica por id y recorta a `max` (descarta los más viejos). */
export const addRecentEntry = (
  list: readonly RecentEntry[],
  entry: Omit<RecentEntry, "at">,
  max: number,
  now: number
): RecentEntry[] => {
  const rest = list.filter((e) => e.id !== entry.id);
  return [{ ...entry, at: now }, ...rest].slice(0, Math.max(0, max));
};

export const removeRecentEntry = (list: readonly RecentEntry[], id: string): RecentEntry[] =>
  list.filter((e) => e.id !== id);
