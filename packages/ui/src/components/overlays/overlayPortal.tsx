import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type KapiOverlayPortalProps = {
  /** Destino del portal (ver `resolveKapiRoot` en hooks/kapiRoot). Si es `null`, no renderiza. */
  root: HTMLElement | null;
  /** Contenido que se portalea a `root`. */
  children: ReactNode;
};

/** Portal fino hacia el nodo `.kapi`. */
export const KapiOverlayPortal = ({ root, children }: KapiOverlayPortalProps) =>
  root ? createPortal(children, root) : null;
