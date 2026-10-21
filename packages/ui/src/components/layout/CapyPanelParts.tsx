import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { CtxSlidingList } from "../navigation/CtxSlidingList";
import { joinClasses } from "../rootProps";
import "./CapyPanelParts.css";

type DivProps = HTMLAttributes<HTMLDivElement>;

/** Etiqueta de sección dentro del panel (mayúsculas chicas). Atributos nativos al `<div>`. */
export const CapyPanelLabel = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("capy-ct", className)} />
);

/** Separador del panel. Atributos nativos al `<div>`. */
export const CapyPanelDivider = ({ className, ...rest }: Omit<DivProps, "children">) => (
  <div {...rest} className={joinClasses("capy-ctxdivider", className)} />
);

/** Texto de ayuda al pie del panel. Atributos nativos al `<div>`. */
export const CapyPanelHint = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("capy-hint", className)} />
);

/** Lista vertical de ítems del panel. Atributos nativos al contenedor `.capy-ctxlist`. */
export const CapyPanelList = ({
  children,
  ...rest
}: Omit<DivProps, "children"> & {
  /** Ítems de la lista (`CapyPanelItem`). */
  children: ReactNode;
}) => <CtxSlidingList {...rest}>{children}</CtxSlidingList>;

export type CapyPanelItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Marca el ítem actual (resaltado y `aria-current="page"`). */
  active?: boolean;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Ícono decorativo antes del texto (va en un contenedor `aria-hidden`). */
  icon?: ReactNode;
  /** Texto del ítem. */
  children: ReactNode;
};

/** Ítem de navegación del panel contextual. `aria-current` sale de `active`; `icon` va antes del texto. */
export const CapyPanelItem = ({
  active = false,
  trailing,
  icon,
  className,
  type = "button",
  children,
  ...rest
}: CapyPanelItemProps) => (
  <button
    {...rest}
    type={type}
    className={joinClasses("capy-ctxitem", active && "capy-ctxitem--on", className)}
    aria-current={active ? "page" : undefined}
  >
    {icon == null || icon === false ? (
      children
    ) : (
      <span className="capy-ctxitem__lead">
        <span className="capy-ctxitem__icon" aria-hidden="true">
          {icon}
        </span>
        <span className="capy-ctxitem__label">{children}</span>
      </span>
    )}
    {trailing}
  </button>
);
