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
