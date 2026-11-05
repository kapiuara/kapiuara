// Lógica PURA de la mecánica "click derecho" (drag-scroll + doble click derecho).
// Separada de los hooks para poder testearla sin DOM de verdad.
import { placePopover } from "../components/overlays/popoverLogic";
import { computedStyleOf } from "./ownerDocument";

/** Elementos sobre los que el click derecho NO inicia drag (son interactivos). */
export const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, label, [role=button], [data-no-drag]";

/** Píxeles que hay que mover (|dx|+|dy|) para considerar que es un drag y no un click. */
export const DRAG_THRESHOLD = 4;

/** Ventana (ms) entre dos clicks derechos para contarlos como "doble". */
export const DOUBLE_CLICK_MS = 450;

export const exceedsDragThreshold = (dx: number, dy: number): boolean =>
  Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD;

export const isDoubleRightClick = (now: number, last: number): boolean =>
  last > 0 && now - last < DOUBLE_CLICK_MS;

/** Opciones del motor para un menú anclado a un punto: sin vuelta, acotado en ambos ejes. */
export const POINT_MENU_PLACEMENT = {
  side: "bottom",
  align: "start",
  offset: 0,
  flip: false,
  shift: "both"
} as const;

/**
 * Clampea la posición de un menú flotante para que no se salga del viewport (wrapper de `placePopover`).
 * @deprecated Usa el motor: `placePopover({ x, y }, size, viewport, { offset: 0, flip: false, shift: "both", margin })`,
 * o `usePlacement` con esas opciones dentro de un componente. Se mantiene hasta 1.0.
 */
export const clampMenuPosition = (
  x: number,
  y: number,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  margin = 8
): { left: number; top: number } => {
  const { left, top } = placePopover({ x, y }, size, viewport, { ...POINT_MENU_PLACEMENT, margin });
  return { left, top };
};

/**
 * Ejes en los que `el` realmente scrollea: el autor lo permite (`overflow` en `auto`/`scroll`) y además hay
 * desborde. Ojo: `overflow: hidden` NO impide el scroll programático (sigue siendo un contenedor de scroll;
 * sólo recorta y esconde la barra), así que asignar `scrollLeft`/`scrollTop` en un eje `hidden` con desborde
 * lo mueve de verdad. Un arrastre tiene que escribir sólo los ejes que devuelve esto.
 */
export const scrollableAxes = (el: HTMLElement): { x: boolean; y: boolean } => {
  const s = computedStyleOf(el);
  return {
    x: /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth,
    y: /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight
  };
};

/** Primer ancestro (incluido el nodo) que realmente scrollea en X o en Y. */
export const findScrollableAncestor = (node: EventTarget | null): HTMLElement | null => {
  for (let el = node as Node | null; el && el !== document.body; el = el.parentElement) {
    if (!(el instanceof HTMLElement)) continue;
    const { x, y } = scrollableAxes(el);
    if (x || y) return el;
  }
  return null;
};

export const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;

/**
 * ¿Hay que suprimir el menú nativo de este `contextmenu`? En táctil, el long-press dispara
 * `contextmenu` y el menú nativo (copiar, abrir enlace…) es lo único que hay: no se toca.
 * Manda el `pointerType` del propio evento (Chrome lo emite como PointerEvent); si no viene,
 * se usa el del último `pointerdown`.
 */
export const shouldInterceptContextMenu = (
  eventPointerType: string | undefined,
  lastPointerType: string | null
): boolean => (eventPointerType || lastPointerType) !== "touch";
