/**
 * Corre `scroller` lo justo para que `item` quede a la vista. `scrollIntoView` no sirve cuando nadie lo pidió:
 * mueve también la página. Un ítem más alto que la caja se ve desde su comienzo.
 */
export const revealInScroller = (item: Element, scroller: Element): void => {
  const { top, bottom } = item.getBoundingClientRect();
  const box = scroller.getBoundingClientRect();
  if (top < box.top) scroller.scrollTop += top - box.top;
  else if (bottom > box.bottom) scroller.scrollTop += Math.min(bottom - box.bottom, top - box.top);
};
