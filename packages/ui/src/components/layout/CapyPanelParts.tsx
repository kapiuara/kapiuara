import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CtxSlidingList } from "../navigation/CtxSlidingList";

/** Etiqueta de sección dentro del panel (mayúsculas chicas). */
export const CapyPanelLabel = ({ children }: { children: ReactNode }) => (
  <div className="capy-ct">{children}</div>
);

export const CapyPanelDivider = () => <div className="capy-ctxdivider" />;

/** Texto de ayuda al pie del panel. */
export const CapyPanelHint = ({ children }: { children: ReactNode }) => (
  <div className="capy-hint">{children}</div>
);

/** Lista vertical de ítems del panel. */
export const CapyPanelList = ({ children }: { children: ReactNode }) => (
  <CtxSlidingList>{children}</CtxSlidingList>
);

export type CapyPanelItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  active?: boolean;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  children: ReactNode;
};

/** Ítem de navegación del panel contextual. */
export const CapyPanelItem = ({
  active = false,
  trailing,
  className = "",
  type = "button",
  children,
  ...rest
}: CapyPanelItemProps) => (
  <button
    type={type}
    className={`capy-ctxitem${active ? " capy-ctxitem--on" : ""}${className ? ` ${className}` : ""}`}
    aria-current={active ? "page" : undefined}
    {...rest}
  >
    {children}
    {trailing}
  </button>
);
