import { useCallback, useEffect, useState } from "react";

export type HashRoute = {
  group: string;
  section: string;
  /** Tercer segmento opcional (p. ej. id de una pantalla de detalle). */ param: string;
};

/** Parsea "#/grupo/seccion[/param]" → { group, section, param }. Pura (testeable). */
export const parseHash = (hash: string): HashRoute => {
  const [group = "", section = "", param = ""] = hash.replace(/^#\/?/, "").split("/");
  return { group, section, param: decodeURIComponent(param) };
};

export const buildHash = (group: string, section: string, param?: string): string =>
  `#/${group}/${section}${param ? `/${encodeURIComponent(param)}` : ""}`;

/** Router mínimo por hash para el playground (sin react-router). */
export const useHashRoute = () => {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const go = useCallback((group: string, section: string, param?: string) => {
    window.location.hash = buildHash(group, section, param);
  }, []);

  return { ...route, go };
};
