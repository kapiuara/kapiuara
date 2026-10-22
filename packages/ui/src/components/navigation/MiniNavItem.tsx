import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./navigation.css";
import type { CapyBadgeVariant } from "../display/CapyBadge";
import { CapyTooltip } from "../overlays/CapyTooltip";
import { joinClasses } from "../rootProps";
import { CapyNavBadge } from "./CapyNavBadge";
import { navBadgeA11yText, type CapyNavBadgeValue } from "./navBadgeLogic";
import { useCapyPanelMini } from "./panelMini";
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
  badge?: CapyNavBadgeValue | undefined;
  /** Color del aviso. */
  badgeTone?: CapyBadgeVariant | undefined;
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
  const { tooltipSide } = useCapyPanelMini();
  const text = nodeText(label);
  const tip = miniTooltipLabel(text, navBadgeA11yText(badge, badgeLabel));
  const cls = joinClasses("capy-ctxitem", "capy-ctxitem--mini", active && "capy-ctxitem--on", className);
  const mark =
    icon == null || icon === false ? (
      <span className="capy-ctxitem__initial">{initials ?? miniInitial(text)}</span>
    ) : (
      icon
    );
  const inner = (
    <>
      <span className="capy-ctxitem__miniicon" aria-hidden="true">
        {mark}
      </span>
      <span className="capy-ctxitem__sr">{label}</span>
      <CapyNavBadge value={badge} tone={badgeTone} label={badgeLabel} placement="corner" />
    </>
  );
  return (
    <CapyTooltip label={tip} prefer={tooltipSide}>
      {href !== undefined ? (
        <a
          className={joinClasses(cls, "capy-ctxitem--link")}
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
              <span className="capy-ctxitem__sr">{newTabLabel}</span>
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
    </CapyTooltip>
  );
};
