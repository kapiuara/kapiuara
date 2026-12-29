/**
 * Corre `scroller` lo justo para que `item` quede a la vista. `scrollIntoView` no sirve cuando nadie lo pidió:
 * mueve también la página. Un ítem más alto que la caja se ve desde su comienzo.
 * `margin` es el aire que queda entre el ítem y el borde, para que se vea que hay más.
 */
export const revealInScroller = (item: Element, scroller: Element, margin = 0): void => {
  const rect = item.getBoundingClientRect();
  const top = rect.top - margin;
  const bottom = rect.bottom + margin;
  const box = scroller.getBoundingClientRect();
  if (top < box.top) scroller.scrollTop += top - box.top;
  else if (bottom > box.bottom) scroller.scrollTop += Math.min(bottom - box.bottom, top - box.top);
};
