import { CapyNavBadge } from "../navigation/CapyNavBadge";
import { NAV_BADGE_PANEL_MAX, type CapyNavBadgeValue } from "../navigation/navBadgeLogic";
import type { CapyBadgeVariant } from "../display/CapyBadge";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { CtxSlidingList } from "../navigation/CtxSlidingList";
import { MiniNavItem } from "../navigation/MiniNavItem";
import { useCapyPanelMini } from "../navigation/panelMini";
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
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: CapyNavBadgeValue | undefined;
  /** Color del aviso, como `CapyBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: CapyBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono decorativo antes del texto (va en un contenedor `aria-hidden`). */
  icon?: ReactNode;
  /** Texto del ítem. */
  children: ReactNode;
};

/** Ítem de navegación del panel contextual. `aria-current` sale de `active`; `icon` va antes del texto. */
export const CapyPanelItem = ({
  active = false,
  trailing,
  badge,
  badgeTone,
  badgeLabel,
  icon,
  className,
  type = "button",
  children,
  ...rest
}: CapyPanelItemProps) => {
  // Panel plegado en modo mini: sólo el ícono, el aviso en la esquina y un tooltip (sin `trailing`).
  const { mini } = useCapyPanelMini();
  if (mini)
    return (
      <MiniNavItem
        {...rest}
        type={type}
        className={className}
        label={children}
        icon={icon}
        active={active}
        badge={badge}
        badgeTone={badgeTone}
        badgeLabel={badgeLabel}
      />
    );
  return (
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
      <CapyNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
      {trailing}
    </button>
  );
};
