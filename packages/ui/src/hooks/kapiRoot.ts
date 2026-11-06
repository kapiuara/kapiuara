import { useEffect, useState, type RefObject } from "react";
import { docOf, rootNodeOf } from "./ownerDocument";
import { usePortalRootOverride } from "./portalRoot";

/** Selector de la raíz de tokens/tema del design system. */
export const KAPI_ROOT_SELECTOR = ".kapi";

const NO_ROOT_WARNING =
  "resolveKapiRoot: no hay ninguna raíz .kapi en el documento, así que los overlays (menús, diálogos, toasts) se montan en <body> sin los tokens del tema. Envuelve la app en <KapiShell> o <KapiRoot>.";
let noRootCheck = false;
let warnedNoRoot = false;

/**
 * Aviso (una vez): el overlay cae en `body` porque el documento no tiene raíz `.kapi`; se ve sin
 * estilos y nada más lo señala. El chequeo va diferido: un overlay abierto en el primer render
 * resuelve antes de que la raíz esté en el documento, y eso no es un error.
 */
const warnNoRoot = (doc: Document) => {
  if (noRootCheck || warnedNoRoot) return;
  noRootCheck = true;
  setTimeout(() => {
    noRootCheck = false;
    if (warnedNoRoot || doc.querySelector(KAPI_ROOT_SELECTOR)) return;
    warnedNoRoot = true;
    console.warn(NO_ROOT_WARNING);
  }, 0);
};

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
  const root =
    from?.closest<HTMLElement>(KAPI_ROOT_SELECTOR) ??
    (tree && tree !== doc ? tree.querySelector<HTMLElement>(KAPI_ROOT_SELECTOR) : null) ??
    doc.querySelector<HTMLElement>(KAPI_ROOT_SELECTOR);
  if (root) return root;
  warnNoRoot(doc);
  return doc.body;
};

/**
 * Destino de portal: se resuelve tras montar (seguro para SSR). Con `anchor`, desde el documento (o
 * shadow root) de ese elemento. Sin `anchor` no hay de dónde deducir la raíz, así que manda la que
 * fijó un `KapiPortalRootProvider` (o la raíz `KapiShell`/`KapiRoot` que envuelve al componente): con
 * varias raíces en una página es la propia y no la primera del documento.
 */
export const useKapiRoot = (anchor?: RefObject<Element | null>): HTMLElement | null => {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const override = usePortalRootOverride();
  useEffect(() => setRoot(resolveKapiRoot(anchor?.current)), [anchor]);
  return anchor ? root : (override ?? root);
};
