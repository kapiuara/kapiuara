import { useEffect, useState, type RefObject } from "react";
import { docOf, rootNodeOf } from "./ownerDocument";

/** Selector de la raíz de tokens/tema del design system. */
export const KAPI_ROOT_SELECTOR = ".kapi";

/**
 * Nodo donde montar overlays (menús, popovers) para que hereden los tokens del tema.
 *
 * Si `from` está dentro de un `<dialog open>` (modal nativo vía `showModal()`), se monta DENTRO
 * de ese dialog: el modal vive en el top-layer y deja todo lo de afuera `inert`, así que un overlay
 * portaleado a `.kapi` (hermano del dialog) quedaría pintado debajo y sin poder clickearse.
 * El dialog igual está dentro de `.kapi`, por lo que hereda los tokens igual.
 *
 * Si no hay dialog, prefiere el `.kapi` ancestro de `from`; si no hay, el primero del árbol de
 * `from` (su shadow root, si vive en uno), después el primero de SU documento (el del iframe, si vive
 * en uno); último recurso: `body`. Sin `from`, el documento global. `null` fuera del navegador (SSR).
 */
export const resolveKapiRoot = (from?: Element | null): HTMLElement | null => {
  const doc = docOf(from);
  if (!doc) return null;
  const openDialog = from?.closest<HTMLElement>("dialog[open]");
  if (openDialog) return openDialog;
  const tree = from ? rootNodeOf(from) : null;
  return (
    from?.closest<HTMLElement>(KAPI_ROOT_SELECTOR) ??
    (tree && tree !== doc ? tree.querySelector<HTMLElement>(KAPI_ROOT_SELECTOR) : null) ??
    doc.querySelector<HTMLElement>(KAPI_ROOT_SELECTOR) ??
    doc.body
  );
};

/**
 * Destino de portal: se resuelve tras montar (seguro para SSR). Con `anchor`, desde el documento (o
 * shadow root) de ese elemento.
 */
export const useKapiRoot = (anchor?: RefObject<Element | null>): HTMLElement | null => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(resolveKapiRoot(anchor?.current)), [anchor]);
  return root;
};
