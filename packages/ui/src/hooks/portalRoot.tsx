import { createContext, useContext, type ReactNode } from "react";

const PortalRootContext = createContext<HTMLElement | null>(null);

export type KapiPortalRootProviderProps = {
  /**
   * Raíz `.kapi` donde se montan los overlays sin ancla (modales, offcanvas, paleta de comandos,
   * carga, toasts) de este subárbol. Hace falta cuando Kapi se renderiza dentro de un `<iframe>` o
   * de un shadow root: sin ancla, el overlay no sabe en qué documento vive. `null`: comportamiento
   * por defecto (el primer `.kapi` del documento).
   */
  root: HTMLElement | null;
  /** Subárbol que usa esa raíz. */
  children?: ReactNode;
};

/**
 * Fija la raíz de portales de los overlays sin ancla de su subárbol (iframes y shadow DOM). Los
 * overlays anclados (popover, menús, select) ya la encuentran solos desde su ancla.
 */
export const KapiPortalRootProvider = ({ root, children }: KapiPortalRootProviderProps) => (
  <PortalRootContext.Provider value={root}>{children}</PortalRootContext.Provider>
);

/** Raíz de portales fijada por `KapiPortalRootProvider` (o `null`). Interno. */
export const usePortalRootOverride = (): HTMLElement | null => useContext(PortalRootContext);
