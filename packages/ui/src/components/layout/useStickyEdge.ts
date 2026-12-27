import { useLayoutEffect, type RefObject } from "react";
import { computedStyleOf, docOf, winOf } from "../../hooks/ownerDocument";
import { onViewportChange, rafThrottle } from "../../hooks/rafThrottle";
/* Las variables que escribe se registran ahí (`@property`, sin herencia). */
import "./layout-primitives.css";

/** Cuánto sube lo fijo para tocar el borde del contenedor: su relleno de arriba, en negativo. */
const EDGE_VAR = "--kapi-sticky-edge";
/** Lo mismo hacia abajo, para lo que se pega al pie. */
const END_VAR = "--kapi-sticky-edge-end";
/** Margen a cada lado hasta el borde del contenedor, si el elemento ocupa todo su ancho útil. */
const GUTTER_VAR = "--kapi-sticky-gutter";
/** Alto que necesita una pila `fill` cuyo contenido no entra (`layout-primitives.css`). */
const REACH_VAR = "--kapi-stackx-reach";

export const scrollsY = (el: Element): boolean => /auto|scroll|overlay/.test(computedStyleOf(el).overflowY);

/** El contenedor que scrollea alrededor de `el`, o `null` si es la ventana. */
export const scrollerOf = (el: Element): HTMLElement | null => {
  const doc = docOf(el);
  for (let at = el.parentElement; at && at !== doc?.body; at = at.parentElement)
    if (at !== doc?.documentElement && scrollsY(at)) return at;
  return null;
};

/**
 * Lo que un elemento fijo necesita y el CSS no puede saber:
 *
 * - `position: sticky` se detiene en el RELLENO del contenedor que scrollea, no en su borde: por ese
 *   hueco se veía pasar el contenido, cortado. Acá se mide el relleno para que `top` lo descuente.
 * - Lo fijo no sale de la caja de su padre, y una pila `fill` mide lo que la pantalla aunque su contenido
 *   siga: pasada una pantalla, la cabecera se iba. Si el contenido no entra, la pila toma su alto. Se
 *   mide y no se resuelve con `min-height: auto`, que hace crecer la pila con un hijo que scrollea solo.
 *
 * Devuelve cómo dejar de medir. Interno.
 */
export const trackStickyEdge = (el: HTMLElement): (() => void) => {
  const parent = el.parentElement;
  const stack = parent?.classList.contains("kapi-stackx--fill") ? parent : null;
  // Se busca en cada medición: al cruzar un corte de ancho puede pasar a scrollear la ventana, o al revés.
  let scroller = scrollerOf(el);
  let onScroller = () => {};

  const measure = () => {
    const now = scrollerOf(el);
    if (now !== scroller) {
      scroller = now;
      onScroller();
    }
    const px = (value: string | undefined) => parseFloat(value ?? "") || 0;
    const box = scroller ? computedStyleOf(scroller) : null;
    const put = (name: string, value: number) =>
      value === 0 ? el.style.removeProperty(name) : el.style.setProperty(name, `${value}px`);
    put(EDGE_VAR, -px(box?.paddingTop));
    put(END_VAR, -px(box?.paddingBottom));
    const [left, right] = [px(box?.paddingLeft), px(box?.paddingRight)];
    const full = scroller !== null && Math.abs(scroller.clientWidth - left - right - el.offsetWidth) <= 1;
    put(GUTTER_VAR, full ? Math.min(left, right) : 0);
    if (!stack) return;
    // Se mide sin el alto propio: con él puesto, la pila no volvería a achicarse.
    const at = scroller?.scrollTop ?? 0;
    stack.style.removeProperty(REACH_VAR);
    // El marcador del final va corrido hacia abajo (`--kapi-fill-end`): eso no es contenido.
    const end = parseFloat(winOf(stack)?.getComputedStyle(stack, "::after").top ?? "") || 0;
    const needed = Math.ceil(stack.scrollHeight - end);
    if (needed > stack.clientHeight + 1) stack.style.setProperty(REACH_VAR, `${needed}px`);
    if (scroller && scroller.scrollTop !== at) scroller.scrollTop = at;
  };
  measure();

  const stops = [onViewportChange(measure, { target: winOf(el) ?? undefined, events: "resize" })];
  if (typeof ResizeObserver !== "undefined") {
    // En el cuadro siguiente: escribir acá cambia lo observado y el navegador avisa un «ResizeObserver loop».
    const later = rafThrottle(measure);
    const sizes = new ResizeObserver(later);
    const watch = () => {
      sizes.disconnect();
      if (scroller) sizes.observe(scroller);
      // La cabecera no: al achicarse guarda su lugar, y medir en cada cuadro de esa animación no cambia nada.
      if (stack) for (const child of Array.from(stack.children)) if (child !== el) sizes.observe(child);
    };
    watch();
    onScroller = watch;
    stops.push(() => {
      sizes.disconnect();
      later.cancel();
    });
    if (stack && typeof MutationObserver !== "undefined") {
      const children = new MutationObserver(watch);
      children.observe(stack, { childList: true });
      stops.push(() => children.disconnect());
    }
  }
  return () => {
    for (const stop of stops) stop();
    for (const name of [EDGE_VAR, END_VAR, GUTTER_VAR]) el.style.removeProperty(name);
    stack?.style.removeProperty(REACH_VAR);
  };
};

/** `trackStickyEdge` mientras `active`. Interno. */
export const useStickyEdge = (ref: RefObject<HTMLElement | null>, active: boolean): void => {
  useLayoutEffect(() => {
    const el = ref.current;
    return active && el ? trackStickyEdge(el) : undefined;
  }, [ref, active]);
};
