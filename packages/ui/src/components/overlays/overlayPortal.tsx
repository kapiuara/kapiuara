import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type KapiuaraOverlayPortalProps = {
  /** Destino del portal (ver `resolveSuaveRoot` en hooks/suaveRoot). Si es `null`, no renderiza. */
  root: HTMLElement | null;
  /** Contenido que se portalea a `root`. */
  children: ReactNode;
};

/** Portal fino hacia el nodo `.kapiuara-suave`. */
export const KapiuaraOverlayPortal = ({ root, children }: KapiuaraOverlayPortalProps) =>
  root ? createPortal(children, root) : null;
