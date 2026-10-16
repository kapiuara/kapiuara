import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type OverlayPortalProps = {
  /** Destino del portal (ver `resolveSuaveRoot` en hooks/suaveRoot). Si es `null`, no renderiza. */
  root: HTMLElement | null;
  children: ReactNode;
};

/** Portal fino hacia el nodo `.capy-suave`. */
export const OverlayPortal = ({ root, children }: OverlayPortalProps) =>
  root ? createPortal(children, root) : null;
