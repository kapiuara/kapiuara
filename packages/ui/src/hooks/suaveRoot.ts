import { useEffect, useState } from "react";

/** Selector de la raíz de tokens/tema de Suave. */
export const SUAVE_ROOT_SELECTOR = ".kapiuara-suave";

/**
 * Nodo donde montar overlays (menús, popovers) para que hereden los tokens del tema.
 *
 * Si `from` está dentro de un `<dialog open>` (modal nativo vía `showModal()`), se monta DENTRO
 * de ese dialog: el modal vive en el top-layer y deja todo lo de afuera `inert`, así que un overlay
 * portaleado a `.kapiuara-suave` (hermano del dialog) quedaría pintado debajo y sin poder clickearse.
 * El dialog igual está dentro de `.kapiuara-suave`, por lo que hereda los tokens igual.
 *
 * Si no hay dialog, prefiere el `.kapiuara-suave` ancestro de `from`; si no hay, el primero del
 * documento; último recurso: `body`. `null` fuera del navegador (SSR).
 */
export const resolveSuaveRoot = (from?: Element | null): HTMLElement | null => {
  if (typeof document === "undefined") return null;
  const openDialog = from?.closest<HTMLElement>("dialog[open]");
  if (openDialog) return openDialog;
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
