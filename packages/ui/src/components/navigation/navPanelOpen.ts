import { matchesQuery, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";

/**
 * Abierto inicial del panel de navegación, igual que `KapiContextSlot`: abierto en escritorio ancho,
 * plegado en angosto y en el celular. Sin hidratar (SSR) arranca abierto y lo pliega el cruce de franja.
 * Interno: lo comparten `KapiNavPanel` y `useKapiNav`, que controlan el slot.
 */
export const defaultPanelOpen = (hydrated: boolean): boolean =>
  !hydrated || !matchesQuery(SHELL_NARROW_QUERY);
