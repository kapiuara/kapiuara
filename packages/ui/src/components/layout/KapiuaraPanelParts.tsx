import { KapiuaraNavBadge } from "../navigation/KapiuaraNavBadge";
import { NAV_BADGE_PANEL_MAX, type KapiuaraNavBadgeValue } from "../navigation/navBadgeLogic";
import type { KapiuaraBadgeVariant } from "../display/KapiuaraBadge";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { CtxSlidingList } from "../navigation/CtxSlidingList";
import { MiniNavItem } from "../navigation/MiniNavItem";
import { useKapiuaraPanelMini } from "../navigation/panelMini";
import { joinClasses } from "../rootProps";
import "./KapiuaraPanelParts.css";

type DivProps = HTMLAttributes<HTMLDivElement>;

/** Etiqueta de sección dentro del panel (mayúsculas chicas). Atributos nativos al `<div>`. */
export const KapiuaraPanelLabel = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapiuara-ct", className)} />
);

/** Separador del panel. Atributos nativos al `<div>`. */
export const KapiuaraPanelDivider = ({ className, ...rest }: Omit<DivProps, "children">) => (
  <div {...rest} className={joinClasses("kapiuara-ctxdivider", className)} />
);

/** Texto de ayuda al pie del panel. Atributos nativos al `<div>`. */
export const KapiuaraPanelHint = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapiuara-hint", className)} />
);

/** Lista vertical de ítems del panel. Atributos nativos al contenedor `.kapiuara-ctxlist`. */
export const KapiuaraPanelList = ({
  children,
  ...rest
}: Omit<DivProps, "children"> & {
  /** Ítems de la lista (`KapiuaraPanelItem`). */
  children: ReactNode;
}) => <CtxSlidingList {...rest}>{children}</CtxSlidingList>;

export type KapiuaraPanelItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Marca el ítem actual (resaltado y `aria-current="page"`). */
  active?: boolean;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiuaraNavBadgeValue | undefined;
  /** Color del aviso, como `KapiuaraBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiuaraBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono decorativo antes del texto (va en un contenedor `aria-hidden`). */
  icon?: ReactNode;
  /** Texto del ítem. */
  children: ReactNode;
};

/** Ítem de navegación del panel contextual. `aria-current` sale de `active`; `icon` va antes del texto. */
export const KapiuaraPanelItem = ({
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
}: KapiuaraPanelItemProps) => {
  // Panel plegado en modo mini: sólo el ícono, el aviso en la esquina y un tooltip (sin `trailing`).
  const { mini } = useKapiuaraPanelMini();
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
      className={joinClasses("kapiuara-ctxitem", active && "kapiuara-ctxitem--on", className)}
      aria-current={active ? "page" : undefined}
    >
      {icon == null || icon === false ? (
        children
      ) : (
        <span className="kapiuara-ctxitem__lead">
          <span className="kapiuara-ctxitem__icon" aria-hidden="true">
            {icon}
          </span>
          <span className="kapiuara-ctxitem__label">{children}</span>
        </span>
      )}
      <KapiuaraNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
      {trailing}
    </button>
  );
};
