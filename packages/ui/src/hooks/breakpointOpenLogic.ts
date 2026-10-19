/**
 * Estado abierto/cerrado de un panel que en desktop es lateral y en móvil es drawer, al cruzar
 * el breakpoint (lógica pura). Devuelve el nuevo estado, o `null` si no hubo cruce.
 *  - desktop → móvil: se cierra (un drawer abierto taparía todo con su backdrop).
 *  - móvil → desktop: vuelve al último estado que tenía en desktop.
 */
export const openOnBreakpointCross = (
  wasMobile: boolean,
  isMobile: boolean,
  lastDesktopOpen: boolean
): boolean | null => {
  if (wasMobile === isMobile) return null;
  return isMobile ? false : lastDesktopOpen;
};
