import { KAPI_ROOT_SELECTOR } from "./kapiRoot";
import { docOf, winOf } from "./ownerDocument";

/** Media query del SO para movimiento reducido. */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type MatchMediaLike = (query: string) => { matches: boolean };

/** `matchMedia` de la ventana de `from` (la del iframe, si vive en uno); sin `from`, la global. */
const matchMediaOf = (from?: Element | null): MatchMediaLike | null => {
  const view = winOf(from);
  return view && typeof view.matchMedia === "function" ? (q) => view.matchMedia(q) : null;
};

/**
 * ¿Hay que reducir el movimiento? Única fuente de verdad en JS, espejo del gate de `kapi.css`:
 * true si el SO pide `prefers-reduced-motion: reduce` O si el `.kapi` que contiene a
 * `from` (o el primero del documento, sin `from`) tiene `data-motion="reduced"` (toggle in-app).
 * `matchMedia` es inyectable para tests; `null` = no disponible (solo decide el toggle).
 */
export const prefersReducedMotion = (
  from?: Element | null,
  matchMedia: MatchMediaLike | null = matchMediaOf(from)
): boolean => {
  if (matchMedia?.(REDUCED_MOTION_QUERY).matches) return true;
  const doc = docOf(from);
  if (!doc) return false;
  const root = from ? from.closest(KAPI_ROOT_SELECTOR) : doc.querySelector(KAPI_ROOT_SELECTOR);
  return root?.getAttribute("data-motion") === "reduced";
};
