import { useEffect, useState } from "react";

/** Breakpoint móvil del shell (mantener sincronizado con shell.css). */
export const SHELL_MOBILE_QUERY = "(max-width: 768px)";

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
