import { useCallback, useMemo, useSyncExternalStore } from "react";

/** Breakpoint móvil del shell (mantener sincronizado con shell.css). */
export const SHELL_MOBILE_QUERY = "(max-width: 768px)";

/**
 * Escritorio angosto: el rail sigue vertical pero el panel ya no entra cómodo. 1024 no es un
 * número nuevo, es el breakpoint que la cáscara ya usa para su padding (`shell.css`). Medido con
 * rail y panel abiertos, el contenido queda en 674px a 1024 contra 930 a 1280; plegando el panel
 * a su riel de 44px recupera 214.
 */
export const SHELL_NARROW_QUERY = "(max-width: 1024px)";

/** `matchMedia` seguro (SSR / jsdom sin matchMedia → false). */
export const matchesQuery = (query: string): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(query).matches;

/* Sin ventana no hay viewport: el servidor (y la hidratación) dibujan como si nada matcheara. */
const serverMatches = () => false;

/**
 * true mientras el viewport cumple la media query. En el servidor y en la pasada de hidratación vale
 * `false` (el HTML del servidor no conoce el viewport); el valor real llega en el render siguiente.
 * En una app sólo de cliente se lee ya en el primer render.
 */
export const useMediaQuery = (query: string): boolean => {
  // Una lista por query: el snapshot y la suscripción miran la misma.
  const list = useMemo(
    () =>
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia(query)
        : null,
    [query]
  );
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!list) return () => {};
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [list]
  );
  const getSnapshot = useCallback(() => list?.matches ?? false, [list]);
  return useSyncExternalStore(subscribe, getSnapshot, serverMatches);
};
