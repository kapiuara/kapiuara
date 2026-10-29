/**
 * Lógica pura de la reserva de alto del `KapiPageHeader`.
 *
 * Al colapsar, el header pierde alto y ese alto sale del flujo del documento: el rango de
 * scroll se achica y el navegador recorta la posición (el "salto"). Un espaciador que devuelve
 * exactamente lo perdido mantiene constante el largo total.
 */

const finitePositive = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * Alto del espaciador: lo que el header perdió respecto de su alto expandido.
 * Nunca negativo: si el actual iguala o supera al expandido (o no hay layout, como en jsdom,
 * donde todo mide 0), no hay nada que devolver.
 */
export const pageHeaderSpacerHeight = (expanded: number, current: number): number =>
  Math.max(0, finitePositive(expanded) - finitePositive(current));

/** Altos naturales del header en sus dos estados, medidos con el ancho actual. */
export type KapiPageHeaderHeights = { expanded: number; collapsed: number };

/**
 * Caja que el componente escribe en el DOM: `height` en px (`null` = no imponer alto, queda
 * `auto`) y la reserva que se devuelve al flujo como margen inferior.
 */
export type KapiPageHeaderBox = { height: number | null; reserve: number };

/**
 * Caja del header para un estado, pensada para que el alto y la reserva animen JUNTOS.
 *
 * Invariante: `height + reserve === expanded` en los dos estados. Si ambos transicionan con la
 * misma curva y duración, la suma vale `expanded` en todo frame (también si la animación se
 * interrumpe a mitad: las dos distancias que faltan son iguales y opuestas), así que el largo del
 * documento no cambia nunca y el navegador no tiene nada que recortar.
 *
 * Sin layout (jsdom) o con una medición fallida devuelve `height: null`: no se impone ningún alto,
 * para que un header real no quede en 0px.
 */
export const pageHeaderBox = (heights: KapiPageHeaderHeights, isCollapsed: boolean): KapiPageHeaderBox => {
  const expanded = finitePositive(heights.expanded);
  const collapsed = finitePositive(heights.collapsed);
  if (expanded <= 0 || collapsed <= 0) return { height: null, reserve: 0 };
  const reserve = pageHeaderSpacerHeight(expanded, collapsed);
  return isCollapsed ? { height: collapsed, reserve } : { height: expanded, reserve: 0 };
};
