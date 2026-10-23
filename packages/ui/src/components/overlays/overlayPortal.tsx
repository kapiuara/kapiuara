import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type KapiuaraOverlayPortalProps = {
  /** Destino del portal (ver `resolveKapiuaraRoot` en hooks/kapiuaraRoot). Si es `null`, no renderiza. */
  root: HTMLElement | null;
  /** Contenido que se portalea a `root`. */
  children: ReactNode;
};

/** Portal fino hacia el nodo `.kapiuara`. */
export const KapiuaraOverlayPortal = ({ root, children }: KapiuaraOverlayPortalProps) =>
  root ? createPortal(children, root) : null;
