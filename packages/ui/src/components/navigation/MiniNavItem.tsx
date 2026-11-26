import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import "./navigation.css";
import type { KapiTone } from "../tone";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { joinClasses } from "../rootProps";
import { KapiNavBadge } from "./KapiNavBadge";
import { renderNavLink } from "./navLink";
import type { KapiRender } from "../renderSlot";
import { navBadgeA11yText, type KapiNavBadgeValue } from "./navBadgeLogic";
import { useKapiPanelMini } from "./panelMini";
import { miniInitial, miniTooltipLabel, nodeText } from "./panelMiniLogic";

export type MiniNavItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Ref al `<button>` (o al elemento de `render`). */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Etiqueta del ítem: queda oculta a la vista pero es el nombre accesible y el texto del tooltip. */
  label: ReactNode;
  /** Ícono; sin él se muestran las iniciales o la inicial de la etiqueta. */
  icon?: ReactNode;
  /** Iniciales (ítems "recientes"). */
  initials?: string | undefined;
  /** Ítem actual. */
  active?: boolean | undefined;
  /** Aviso en la esquina del ícono. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso. */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso. */
  badgeLabel?: string | undefined;
  /** Enlace real en vez de botón. */
  href?: string | undefined;
  /** El elemento que dibuja el enlace (el `<Link>` del router); `onClick` corre después del suyo. Con `render`, `href` se ignora. */
  render?: KapiRender | undefined;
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
  render,
  newTab,
  newTabLabel,
  className,
  disabled,
  onClick,
  ref,
  type = "button",
  ...rest
}: MiniNavItemProps) => {
  const { tooltipSide } = useKapiPanelMini();
  const text = nodeText(label);
  const tip = miniTooltipLabel(text, navBadgeA11yText(badge, badgeLabel));
  const cls = joinClasses("kapi-ctxitem", "kapi-ctxitem--mini", active && "kapi-ctxitem--on", className);
  const mark =
    icon == null || icon === false ? (
      <span className="kapi-ctxitem__initial">{initials ?? miniInitial(text)}</span>
    ) : (
      icon
    );
  const inner = (
    <>
      <span className="kapi-ctxitem__miniicon" aria-hidden="true">
        {mark}
      </span>
      <span className="kapi-ctxitem__sr">{label}</span>
      <KapiNavBadge value={badge} tone={badgeTone} label={badgeLabel} placement="corner" />
    </>
  );
  return (
    <KapiTooltip label={tip} prefer={tooltipSide}>
      {href !== undefined || render !== undefined ? (
        renderNavLink({
          render,
          href,
          newTab,
          disabled,
          active,
          className: joinClasses(cls, "kapi-ctxitem--link"),
          // Un `href` nativo navega solo: no recibe `onClick`. Con `render` el handler corre igual.
          onClick: render !== undefined ? onClick : undefined,
          ref: ref as Ref<HTMLElement> | undefined,
          children: (
            <>
              {inner}
              {newTab && (
                <>
                  {" "}
                  <span className="kapi-ctxitem__sr">{newTabLabel}</span>
                </>
              )}
            </>
          )
        })
      ) : (
        <button
          {...rest}
          ref={ref}
          type={type}
          className={cls}
          disabled={disabled}
          onClick={onClick}
          aria-current={active ? "page" : undefined}
        >
          {inner}
        </button>
      )}
    </KapiTooltip>
  );
};
