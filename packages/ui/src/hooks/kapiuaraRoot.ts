import { useEffect, useState } from "react";

/** Selector de la raíz de tokens/tema del design system. */
export const KAPIUARA_ROOT_SELECTOR = ".kapiuara";

/**
 * Nodo donde montar overlays (menús, popovers) para que hereden los tokens del tema.
 *
 * Si `from` está dentro de un `<dialog open>` (modal nativo vía `showModal()`), se monta DENTRO
 * de ese dialog: el modal vive en el top-layer y deja todo lo de afuera `inert`, así que un overlay
 * portaleado a `.kapiuara` (hermano del dialog) quedaría pintado debajo y sin poder clickearse.
 * El dialog igual está dentro de `.kapiuara`, por lo que hereda los tokens igual.
 *
 * Si no hay dialog, prefiere el `.kapiuara` ancestro de `from`; si no hay, el primero del
 * documento; último recurso: `body`. `null` fuera del navegador (SSR).
 */
export const resolveKapiuaraRoot = (from?: Element | null): HTMLElement | null => {
  if (typeof document === "undefined") return null;
  const openDialog = from?.closest<HTMLElement>("dialog[open]");
  if (openDialog) return openDialog;
  return (
    from?.closest<HTMLElement>(KAPIUARA_ROOT_SELECTOR) ??
    document.querySelector<HTMLElement>(KAPIUARA_ROOT_SELECTOR) ??
    document.body
  );
};

/** Destino de portal: se resuelve tras montar (seguro para SSR). */
export const useKapiuaraRoot = (): HTMLElement | null => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(resolveKapiuaraRoot()), []);
  return root;
};
