import { useCallback } from "react";
import { addRecentEntry, removeRecentEntry, type RecentEntry } from "./recentLogic";
import { usePersistentState } from "./usePersistentState";

export type { RecentEntry } from "./recentLogic";

export type UseRecentOptions = {
  /** Máximo de entradas guardadas. Default 8. */
  max?: number | undefined;
};

export type UseRecentResult = {
  recents: RecentEntry[];
  push: (entry: Omit<RecentEntry, "at">) => void;
  remove: (id: string) => void;
  clear: () => void;
};

/**
 * "Recientes" persistidos. Es una comodidad de UX, NO autorización:
 * el id guardado es un puntero y la app debe re-chequear permisos al abrir.
 */
export const useRecent = (key: string | null, options?: UseRecentOptions): UseRecentResult => {
  const max = options?.max ?? 8;
  const [recents, setRecents, { clear }] = usePersistentState<RecentEntry[]>(key, []);

  const push = useCallback(
    (entry: Omit<RecentEntry, "at">) => setRecents((list) => addRecentEntry(list, entry, max, Date.now())),
    [setRecents, max]
  );
  const remove = useCallback((id: string) => setRecents((list) => removeRecentEntry(list, id)), [setRecents]);

  return { recents, push, remove, clear };
};
