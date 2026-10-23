import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./navigation.css";
import type { KapiuaraBadgeVariant } from "../display/KapiuaraBadge";
import { KapiuaraTooltip } from "../overlays/KapiuaraTooltip";
import { joinClasses } from "../rootProps";
import { KapiuaraNavBadge } from "./KapiuaraNavBadge";
import { navBadgeA11yText, type KapiuaraNavBadgeValue } from "./navBadgeLogic";
import { useKapiuaraPanelMini } from "./panelMini";
import { miniInitial, miniTooltipLabel, nodeText } from "./panelMiniLogic";

type MiniNavItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Etiqueta del ítem: queda oculta a la vista pero es el nombre accesible y el texto del tooltip. */
  label: ReactNode;
  /** Ícono; sin él se muestran las iniciales o la inicial de la etiqueta. */
  icon?: ReactNode;
  /** Iniciales (ítems "recientes"). */
  initials?: string | undefined;
  /** Ítem actual. */
  active?: boolean | undefined;
  /** Aviso en la esquina del ícono. */
  badge?: KapiuaraNavBadgeValue | undefined;
  /** Color del aviso. */
  badgeTone?: KapiuaraBadgeVariant | undefined;
  /** Texto accesible del aviso. */
  badgeLabel?: string | undefined;
  /** Enlace real en vez de botón. */
  href?: string | undefined;
  /** Abre el enlace en una pestaña nueva. */
  newTab?: boolean | undefined;
  /** Aviso de pestaña nueva para lectores de pantalla. */
  newTabLabel?: string | undefined;
};

/**
 * Con `href` se dibuja un `<a>` que navega solo: los atributos de botón (`onClick` incluido) no se le pasan,
 * igual que un ítem enlace desplegado no llama a `onSelect`.
 *
 * Ítem de navegación del panel plegado en modo mini: sólo el ícono (o la inicial), el aviso en la esquina y
 * un tooltip con el título y el aviso. La etiqueta sigue en el DOM (oculta a la vista) como nombre accesible.
 */
export const MiniNavItem = ({
  label,
  icon,
  initials,
  active = false,
  badge,
  badgeTone,
  badgeLabel,
  href,
  newTab,
  newTabLabel,
  className,
  disabled,
  type = "button",
  ...rest
}: MiniNavItemProps) => {
  const { tooltipSide } = useKapiuaraPanelMini();
  const text = nodeText(label);
  const tip = miniTooltipLabel(text, navBadgeA11yText(badge, badgeLabel));
  const cls = joinClasses(
    "kapiuara-ctxitem",
    "kapiuara-ctxitem--mini",
    active && "kapiuara-ctxitem--on",
    className
  );
  const mark =
    icon == null || icon === false ? (
      <span className="kapiuara-ctxitem__initial">{initials ?? miniInitial(text)}</span>
    ) : (
      icon
    );
  const inner = (
    <>
      <span className="kapiuara-ctxitem__miniicon" aria-hidden="true">
        {mark}
      </span>
      <span className="kapiuara-ctxitem__sr">{label}</span>
      <KapiuaraNavBadge value={badge} tone={badgeTone} label={badgeLabel} placement="corner" />
    </>
  );
  return (
    <KapiuaraTooltip label={tip} prefer={tooltipSide}>
      {href !== undefined ? (
        <a
          className={joinClasses(cls, "kapiuara-ctxitem--link")}
          href={disabled ? undefined : href}
          rel="noopener noreferrer"
          target={newTab ? "_blank" : undefined}
          aria-current={active ? "page" : undefined}
          aria-disabled={disabled || undefined}
        >
          {inner}
          {newTab && (
            <>
              {" "}
              <span className="kapiuara-ctxitem__sr">{newTabLabel}</span>
            </>
          )}
        </a>
      ) : (
        <button
          {...rest}
          type={type}
          className={cls}
          disabled={disabled}
          aria-current={active ? "page" : undefined}
        >
          {inner}
        </button>
      )}
    </KapiuaraTooltip>
  );
};
