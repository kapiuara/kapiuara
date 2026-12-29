export type SlidingIndicatorBox = { x: number; y: number; width: number; height: number };

type BoxLike = { left: number; top: number; width: number; height: number };

/**
 * `item` relativo a `outer` y sin la escala de una animación en curso (`size` es la medida de layout de
 * `outer`): el indicador vive ADENTRO de lo escalado, así que una caja leída a 0,96 quedaría corrida y
 * angosta al terminar de abrirse el modal.
 */
export const unscaleRect = (
  item: BoxLike,
  outer: BoxLike,
  size: { width: number; height: number }
): BoxLike => {
  const sx = outer.width > 0 && size.width > 0 ? size.width / outer.width : 1;
  const sy = outer.height > 0 && size.height > 0 ? size.height / outer.height : 1;
  return {
    left: (item.left - outer.left) * sx,
    top: (item.top - outer.top) * sy,
    width: item.width * sx,
    height: item.height * sy
  };
};

/**
 * Caja del indicador deslizante relativa al padding-box del contenedor (origen del `position:absolute`).
 * Se calcula con rects de viewport + scroll + borde del contenedor, así sirve igual para layouts
 * verticales, horizontales con scroll, y para ítems dentro de un wrapper intermedio.
 *
 * Sirve igual en RTL: ahí `scrollLeft` vale 0 al inicio y se vuelve negativo hacia el fin (convención
 * actual de Chrome, Firefox y Safari), y el `left: 0` del indicador es el borde izquierdo del
 * padding-box sin scrollear, así que la misma resta lo deja sobre el ítem (verificado en Chrome).
 */
export const slidingIndicatorBox = (
  item: BoxLike,
  container: BoxLike,
  scroll: { left: number; top: number } = { left: 0, top: 0 },
  border: { left: number; top: number } = { left: 0, top: 0 }
): SlidingIndicatorBox => ({
  x: Math.round(item.left - container.left - border.left + scroll.left),
  y: Math.round(item.top - container.top - border.top + scroll.top),
  width: Math.round(item.width),
  height: Math.round(item.height)
});
