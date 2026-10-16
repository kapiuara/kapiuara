import { useEffect, useState } from "react";

/** Selector de la raíz de tokens/tema de Suave. */
export const SUAVE_ROOT_SELECTOR = ".capy-suave";

/**
 * Nodo `.capy-suave` donde montar overlays para que hereden los tokens del tema.
 * Prefiere el ancestro de `from`; si no hay, el primero del documento; último recurso: `body`.
 * `null` fuera del navegador (SSR).
 */
export const resolveSuaveRoot = (from?: Element | null): HTMLElement | null => {
  if (typeof document === "undefined") return null;
  return (
    from?.closest<HTMLElement>(SUAVE_ROOT_SELECTOR) ??
    document.querySelector<HTMLElement>(SUAVE_ROOT_SELECTOR) ??
    document.body
  );
};

/** Destino de portal: se resuelve tras montar (seguro para SSR). */
export const useSuaveRoot = (): HTMLElement | null => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(resolveSuaveRoot()), []);
  return root;
};
