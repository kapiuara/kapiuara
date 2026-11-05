/**
 * Documento y ventana DUEÑOS de un nodo. Un componente puede vivir en un `<iframe>` (portal de React a
 * `iframe.contentDocument`) o dentro de un shadow root: los listeners, el portal, el foco, el viewport
 * y `matchMedia` tienen que salir de SU documento, no del `document`/`window` globales. Sin nodo (o
 * fuera del navegador) cae en los globales; `null` en SSR.
 */

/** Documento dueño de `node` (o el global). `null` en SSR. */
export const docOf = (node?: Node | null): Document | null => {
  if (node) return node.nodeType === 9 ? (node as Document) : node.ownerDocument;
  return typeof document === "undefined" ? null : document;
};

/** Ventana del documento dueño de `node` (o la global). `null` en SSR o en un documento sin ventana. */
export const winOf = (node?: Node | null): (Window & typeof globalThis) | null => {
  const doc = node ? docOf(node) : null;
  if (doc) return doc.defaultView as (Window & typeof globalThis) | null;
  return typeof window === "undefined" ? null : window;
};

/** Raíz del árbol de `node`: el `ShadowRoot` que lo contiene o su `Document`. */
export const rootNodeOf = (node?: Node | null): Document | ShadowRoot | null => {
  if (!node) return docOf();
  const root = node.getRootNode();
  return root.nodeType === 9 || root.nodeType === 11 ? (root as Document | ShadowRoot) : docOf(node);
};

/**
 * Elemento enfocado de verdad en el documento de `node`: atraviesa los shadow roots abiertos
 * (`document.activeElement` es el host; el foco real está en `host.shadowRoot.activeElement`).
 */
export const activeElementOf = (node?: Node | null): Element | null => {
  let active = docOf(node)?.activeElement ?? null;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
};

/** `activeElementOf` como `HTMLElement` (o `null`), para guardar y devolver el foco. */
export const activeHTMLElementOf = (node?: Node | null): HTMLElement | null => {
  const active = activeElementOf(node);
  const view = winOf(node);
  return active && view && active instanceof view.HTMLElement ? active : null;
};

/**
 * ¿El evento nació dentro de `zone`? Usa `composedPath()`: desde un listener en `document` el
 * `target` de un evento de un shadow root se retargetea al host, el camino compuesto no.
 */
export const eventWithin = (event: Event, zone: Node | null | undefined): boolean => {
  if (!zone) return false;
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  if (path.length > 0) return path.includes(zone);
  const target = event.target as Node | null;
  return !!target && typeof target.nodeType === "number" && zone.contains(target);
};

/** Estilo computado con la ventana dueña del elemento (sus media queries y su hoja de estilos). */
export const computedStyleOf = (el: Element): CSSStyleDeclaration =>
  (winOf(el) ?? window).getComputedStyle(el);
