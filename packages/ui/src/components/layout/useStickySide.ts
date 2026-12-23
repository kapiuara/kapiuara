import { useCallback, type RefCallback } from "react";
import { computedStyleOf, docOf, winOf } from "../../hooks/ownerDocument";
import { onViewportChange } from "../../hooks/rafThrottle";

const MAX_VAR = "--kapi-split-side-max";
const scrollsY = (el: Element): boolean => /auto|scroll|overlay/.test(computedStyleOf(el).overflowY);

/** El contenedor que scrollea alrededor de `el`, o `null` si es la ventana. */
const scrollerOf = (el: Element): HTMLElement | null => {
  const doc = docOf(el);
  for (let at = el.parentElement; at && at !== doc?.body; at = at.parentElement)
    if (at !== doc?.documentElement && scrollsY(at)) return at;
  return null;
};

/** El ítem actual: `aria-current`, o el elegido de un árbol o una lista. */
const currentOf = (side: Element): Element | null =>
  side.querySelector('[aria-current]:not([aria-current="false"])') ??
  side.querySelector('[aria-selected="true"]');

/**
 * Trae `item` a la vista scrolleando sólo lo que hay entre él y `side`. `scrollIntoView` no sirve:
 * mueve también la página.
 */
const reveal = (item: Element, side: Element): void => {
  for (let at = item.parentElement; at && side.contains(at); at = at.parentElement) {
    if (at.scrollHeight <= at.clientHeight || !scrollsY(at)) continue;
    const { top, bottom } = item.getBoundingClientRect();
    const box = at.getBoundingClientRect();
    if (top < box.top) at.scrollTop += top - box.top;
    // Un ítem más alto que la caja se ve desde su comienzo.
    else if (bottom > box.bottom) at.scrollTop += Math.min(bottom - box.bottom, top - box.top);
  }
};

/**
 * Lo que `KapiSplit stickySide` no puede saber desde el CSS: el alto visible del contenedor que
 * scrollea (sin su relleno, que `position: sticky` también descuenta) y cuándo cambia el ítem actual.
 * Si scrollea la ventana, el alto sigue siendo el del CSS. Interno.
 */
export const useStickySide = (active: boolean): RefCallback<HTMLDivElement> =>
  useCallback(
    (side: HTMLDivElement | null) => {
      if (!active || !side) return undefined;
      const stops: (() => void)[] = [];

      const scroller = scrollerOf(side);
      if (scroller) {
        let set = "";
        const measure = () => {
          // Se mide sin el tope propio: el alto de un contenedor sin alto fijo (un modal, un panel con
          // `max-height`) depende de esta columna, y con el tope puesto no la dejaría crecer. Sacarlo
          // recorta lo que estaba desplazado adentro, así que se repone.
          const before = Array.from(side.children, (el) => [el, el.scrollTop] as const);
          side.style.removeProperty(MAX_VAR);
          const style = computedStyleOf(scroller);
          const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
          const visible = Math.min(scroller.clientHeight, winOf(side)?.innerHeight ?? Infinity) - pad;
          // Si no scrollea, su alto es el de lo que tiene adentro y no dice cuánto lugar hay; oculto, es 0.
          // En los dos casos queda el del CSS.
          const next = visible > 0 && scroller.scrollHeight > scroller.clientHeight ? `${visible}px` : "";
          if (next !== "") side.style.setProperty(MAX_VAR, next);
          for (const [el, top] of before) if (el.scrollTop !== top) el.scrollTop = top;
          if (next === set) return;
          set = next;
          const item = currentOf(side);
          if (item) reveal(item, side);
        };
        measure();
        stops.push(onViewportChange(measure, { target: winOf(side) ?? undefined, events: "resize" }), () =>
          side.style.removeProperty(MAX_VAR)
        );
        if (typeof ResizeObserver !== "undefined") {
          const sizes = new ResizeObserver(measure);
          sizes.observe(scroller);
          // Lo de adentro puede empezar a no entrar sin que el contenedor cambie de tamaño.
          if (side.parentElement) sizes.observe(side.parentElement);
          stops.push(() => sizes.disconnect());
        }
      }

      let shown: Element | null = null;
      const follow = () => {
        const item = currentOf(side);
        if (item && item !== shown) reveal(item, side);
        shown = item;
      };
      follow();
      if (typeof MutationObserver !== "undefined") {
        const changes = new MutationObserver(follow);
        changes.observe(side, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["aria-current", "aria-selected"]
        });
        stops.push(() => changes.disconnect());
      }
      return () => stops.forEach((stop) => stop());
    },
    [active]
  );
