import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type CapyOverlayPortalProps = {
  /** Destino del portal (ver `resolveSuaveRoot` en hooks/suaveRoot). Si es `null`, no renderiza. */
  root: HTMLElement | null;
  /** Contenido que se portalea a `root`. */
  children: ReactNode;
};

/** Portal fino hacia el nodo `.capy-suave`. */
export const CapyOverlayPortal = ({ root, children }: CapyOverlayPortalProps) =>
  root ? createPortal(children, root) : null;
