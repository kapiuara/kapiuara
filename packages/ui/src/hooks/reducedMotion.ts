import { KAPI_ROOT_SELECTOR } from "./kapiRoot";

/** Media query del SO para movimiento reducido. */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type MatchMediaLike = (query: string) => { matches: boolean };

const defaultMatchMedia = (): MatchMediaLike | null =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? (q) => window.matchMedia(q)
    : null;

/**
 * ¿Hay que reducir el movimiento? Única fuente de verdad en JS, espejo del gate de `kapi.css`:
 * true si el SO pide `prefers-reduced-motion: reduce` O si el `.kapi` que contiene a
 * `from` (o el primero del documento, sin `from`) tiene `data-motion="reduced"` (toggle in-app).
 * `matchMedia` es inyectable para tests; `null` = no disponible (solo decide el toggle).
 */
export const prefersReducedMotion = (
  from?: Element | null,
  matchMedia: MatchMediaLike | null = defaultMatchMedia()
): boolean => {
  if (matchMedia?.(REDUCED_MOTION_QUERY).matches) return true;
  if (typeof document === "undefined") return false;
  const root = from ? from.closest(KAPI_ROOT_SELECTOR) : document.querySelector(KAPI_ROOT_SELECTOR);
  return root?.getAttribute("data-motion") === "reduced";
};
