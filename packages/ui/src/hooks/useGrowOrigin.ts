import { useCallback, useState, type MouseEvent } from "react";
import { rectCenter, type GrowOrigin } from "./growOriginLogic";

export type { GrowOrigin } from "./growOriginLogic";

/**
 * Captura el centro del botón disparador para que un overlay (p. ej. `KapiuaraModal`
 * con `growFrom`) "crezca" desde ahí. Uso: `onClick={(e) => { grow.capture(e); setOpen(true); }}`
 * y `grow.clear()` al cerrar.
 */
export const useGrowOrigin = () => {
  const [origin, setOrigin] = useState<GrowOrigin | null>(null);

  const capture = useCallback((e: MouseEvent) => {
    setOrigin(rectCenter(e.currentTarget.getBoundingClientRect()));
  }, []);

  const clear = useCallback(() => setOrigin(null), []);

  return { origin, capture, clear };
};
