/** Ancho y alto del borde exterior de una caja, sin la escala de una animación. */
export type LayoutSize = { width: number; height: number };

/**
 * El rect trae la medida con decimales pero achicada por un `scale` en curso; `offset*` ignora la escala
 * pero redondea. Mientras difieran en menos de 1px es sólo el redondeo y vale el rect.
 */
const unscaled = (rect: number, offset: number): number =>
  offset > 0 && Math.abs(rect - offset) >= 1 ? offset : rect;

/**
 * Mide `el` como quedó en el layout. Los modales y menús entran con `scale` (`kapi-pop`), y quien mide UNA
 * vez al montar con `getBoundingClientRect` guarda una caja 4% más chica: al terminar la animación el
 * tamaño de layout no cambió, el `ResizeObserver` no avisa y la medida queda mal para siempre.
 *
 * Para lo que se compara con el puntero o la ventana sí va `getBoundingClientRect`: ahí importa lo que se ve.
 */
export const layoutSizeOf = (el: Element): LayoutSize => {
  const { width, height } = el.getBoundingClientRect();
  const { offsetWidth = 0, offsetHeight = 0 } = el as Partial<HTMLElement>;
  return { width: unscaled(width, offsetWidth), height: unscaled(height, offsetHeight) };
};
