import { useEffect, useState } from "react";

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

/** true mientras el viewport cumple la media query. */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() => matchesQuery(query));

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
};
