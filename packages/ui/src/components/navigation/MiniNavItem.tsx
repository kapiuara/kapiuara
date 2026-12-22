import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import "./ctxList.css";
import "./MiniNavItem.css";
import type { KapiTone } from "../tone";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { KapiNavBadge } from "./KapiNavBadge";
import { renderNavLink } from "./navLink";
import type { KapiRender } from "../renderSlot";
import { navBadgeA11yText, type KapiNavBadgeValue } from "./navBadgeLogic";
import { useKapiPanelMini } from "./panelMini";
import { miniInitial, miniTooltipLabel, nodeText } from "./panelMiniLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { MINI_NAV_ITEM_SLOTS } from "./miniNavItemSlots";

/** Partes de `KapiMiniNavItem` que acepta `classNames` (`root`, `icon`, `initial`). */
export type KapiMiniNavItemClassNames = KapiClassNames<"miniNavItem">;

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
  /**
   * Clases por parte (`root`, `icon`, `initial`): `classNames={{ initial: "mi-pildora" }}`. Se
   * suman a las propias, sin reemplazarlas. Cada parte además lleva `data-slot="miniNavItem-<parte>"`.
   */
  classNames?: KapiMiniNavItemClassNames | undefined;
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
  classNames,
  disabled,
  onClick,
  ref,
  type = "button",
  ...rest
}: MiniNavItemProps) => {
  const { tooltipSide } = useKapiPanelMini();
  const text = nodeText(label);
  const tip = miniTooltipLabel(text, navBadgeA11yText(badge, badgeLabel));
  const rootSlot = (...extra: Array<string | false | undefined>) =>
    slot(
      MINI_NAV_ITEM_SLOTS,
      "root",
      classNames,
      "kapi-ctxitem--mini",
      active && "kapi-ctxitem--on",
      ...extra,
      className
    );
  const link = rootSlot("kapi-ctxitem--link");
  const mark =
    icon == null || icon === false ? (
      <span {...slot(MINI_NAV_ITEM_SLOTS, "initial", classNames)}>{initials ?? miniInitial(text)}</span>
    ) : (
      icon
    );
  const inner = (
    <>
      <span {...slot(MINI_NAV_ITEM_SLOTS, "icon", classNames)} aria-hidden="true">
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
          className: link.className ?? "",
          // `data-slot` va en `extra` y no en la clase: es el mismo camino que el ítem del rail.
          extra: { "data-slot": link["data-slot"] },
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
          {...rootSlot()}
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
