import { KapiNavBadge } from "../navigation/KapiNavBadge";
import { NAV_BADGE_PANEL_MAX, type KapiNavBadgeValue } from "../navigation/navBadgeLogic";
import type { KapiTone } from "../tone";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from "react";
import { CtxSlidingList } from "../navigation/CtxSlidingList";
import { MiniNavItem } from "../navigation/MiniNavItem";
import { useKapiPanelMini } from "../navigation/panelMini";
import { joinClasses } from "../rootProps";
import "./KapiPanelParts.css";

type DivProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Etiqueta de sección dentro del panel (mayúsculas chicas). Atributos nativos al `<div>`. */
export const KapiPanelLabel = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapi-ct", className)} />
);

/** Separador del panel. Atributos nativos al `<div>`. */
export const KapiPanelDivider = ({ className, ...rest }: Omit<DivProps, "children">) => (
  <div {...rest} className={joinClasses("kapi-ctxdivider", className)} />
);

/** Texto de ayuda al pie del panel. Atributos nativos al `<div>`. */
export const KapiPanelHint = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapi-hint", className)} />
);

/** Lista vertical de ítems del panel. Atributos nativos al contenedor `.kapi-ctxlist`. */
export const KapiPanelList = ({
  children,
  ...rest
}: Omit<DivProps, "children"> & {
  /** Ítems de la lista (`KapiPanelItem`). */
  children: ReactNode;
}) => <CtxSlidingList {...rest}>{children}</CtxSlidingList>;

export type KapiPanelItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Ref al `<button>` del ítem. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Marca el ítem actual (resaltado y `aria-current="page"`). */
  active?: boolean | undefined;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono decorativo antes del texto (va en un contenedor `aria-hidden`). */
  icon?: ReactNode;
  /** Texto del ítem. */
  children: ReactNode;
};

/** Ítem de navegación del panel contextual. `aria-current` sale de `active`; `icon` va antes del texto. */
export const KapiPanelItem = ({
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
}: KapiPanelItemProps) => {
  // Panel plegado en modo mini: sólo el ícono, el aviso en la esquina y un tooltip (sin `trailing`).
  const { mini } = useKapiPanelMini();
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
      className={joinClasses("kapi-ctxitem", active && "kapi-ctxitem--on", className)}
      aria-current={active ? "page" : undefined}
    >
      {icon == null || icon === false ? (
        children
      ) : (
        <span className="kapi-ctxitem__lead">
          <span className="kapi-ctxitem__icon" aria-hidden="true">
            {icon}
          </span>
          <span className="kapi-ctxitem__label">{children}</span>
        </span>
      )}
      <KapiNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
      {trailing}
    </button>
  );
};
