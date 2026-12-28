import { computedStyleOf, docOf, winOf } from "./ownerDocument";

/**
 * Borde inferior ocupado del viewport: en el celular el rail del shell pasa a ser una barra al pie y
 * todo lo que se posiciona contra la ventana (menús, popovers, el FAB) tiene que quedar por encima.
 * El rail lo publica en `--kapi-viewport-inset-bottom` (en `<html>`); el CSS lo usa con `var()` y el
 * JS con `viewportInsetBottom()`.
 */

/** Variable CSS (en `<html>`) con el alto ocupado al pie de la ventana, en px. */
export const VIEWPORT_INSET_BOTTOM_VAR = "--kapi-viewport-inset-bottom";

type Size = { width: number; height: number };

/** La ventana útil: `height` es el borde inferior; `top`, el superior, sólo con el teclado abierto. */
type VisibleSize = Size & { top?: number | undefined };

/** Lo que se usa de `window.visualViewport`. */
type VisualArea = { height: number; offsetTop: number; scale: number };

/** Menos que esto no es un teclado: una barra de scroll o el redondeo. */
const KEYBOARD_MIN = 40;

/**
 * Lo que el teclado del celular deja fuera de la vista. Android e iOS no cambian `innerHeight` al abrirlo:
 * achican `visualViewport`, y iOS además lo corre (`offsetTop`). `null` sin teclado; un zoom con los dedos
 * también lo achica y no cuenta.
 */
export const keyboardInsets = (
  innerHeight: number,
  visual: VisualArea | null | undefined
): { top: number; bottom: number } | null => {
  if (!visual || visual.scale > 1.01) return null;
  const hidden = innerHeight - visual.height;
  if (hidden < KEYBOARD_MIN) return null;
  const top = Math.min(hidden, Math.max(0, Math.round(visual.offsetTop)));
  return { top, bottom: Math.round(hidden - top) };
};

/**
 * Alto que ocupa una barra al pie: solo cuenta si cruza al menos el 60% del ancho y toca el borde
 * inferior (un rail vertical de escritorio o una barra que no llega abajo no descuentan nada).
 */
export const bottomBarInset = (
  rect: { top: number; bottom: number; left: number; width: number },
  viewport: Size
): number => {
  if (rect.width < viewport.width * 0.6) return 0;
  if (rect.bottom < viewport.height - 2) return 0;
  return Math.max(0, Math.round(viewport.height - rect.top));
};

/** Lee el valor de la variable (`"70px"`); vacío, inválido o negativo vale 0. */
export const parseInset = (raw: string): number => {
  const n = Number.parseFloat(raw.trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** El viewport sin el borde inferior ocupado. */
export const insetViewport = (viewport: Size, insetBottom: number): Size => ({
  width: viewport.width,
  height: Math.max(0, viewport.height - insetBottom)
});

/**
 * Alto ocupado al pie ahora mismo, en el documento de `node` (el global sin `node`). 0 fuera del
 * navegador o sin barra.
 */
export const viewportInsetBottom = (node?: Node | null): number => {
  const doc = docOf(node);
  return doc
    ? parseInset(computedStyleOf(doc.documentElement).getPropertyValue(VIEWPORT_INSET_BOTTOM_VAR))
    : 0;
};

/** Como `placementViewport`, sin mirar el teclado: para lo que se queda en su lugar cuando se abre. */
export const layoutViewport = (node?: Node | null): Size => {
  const view = winOf(node) ?? window;
  return insetViewport({ width: view.innerWidth, height: view.innerHeight }, viewportInsetBottom(node));
};

/**
 * Tamaño útil de la ventana para posicionar: `innerWidth` × (`innerHeight` − borde inferior). Con el
 * teclado del celular abierto termina donde empieza el teclado y suma `top`, el borde superior visible. La
 * ventana es la del documento de `node` (la de su iframe); sin `node`, la global.
 */
export const placementViewport = (node?: Node | null): VisibleSize => {
  const view = winOf(node) ?? window;
  const layout = layoutViewport(node);
  const keyboard = keyboardInsets(view.innerHeight, view.visualViewport);
  if (!keyboard) return layout;
  // El teclado tapa también la barra del pie: vale el borde que quede más arriba, no la suma.
  return {
    width: layout.width,
    height: Math.min(layout.height, view.innerHeight - keyboard.bottom),
    top: keyboard.top
  };
};
