import { useLayoutEffect, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import type { KapiTone } from "../tone";
import { KapiNavBadge } from "./KapiNavBadge";
import type { KapiNavBadgeValue } from "./navBadgeLogic";
import { useNavContext } from "./navContext";
import { renderNavLink } from "./navLink";
import { NAV_SLOTS } from "./navSlots";
import "./navigation.css";
import "./KapiNav.css";

/** Atributos nativos (`id`, `onClick`, `aria-*`, `data-*`…) van al elemento que se dibuja. */
export type KapiNavLinkProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Texto (o contenido) del enlace. */
  children?: ReactNode;
  /**
   * Es la página actual: lleva el aspecto de activo, `aria-current="page"` y el indicador deslizante de
   * `KapiNav` se mueve hasta acá. Con `role="tab"` (o dentro de un `KapiNav role="tablist"`) escribe
   * `aria-selected` en vez de `aria-current`. La app lo decide, normalmente desde el router.
   */
  active?: boolean | undefined;
  /**
   * Destino nativo: dibuja un `<a href>` que navega con carga completa de página. Para navegar sin
   * recargar con tu router, `render`. Sin `href` ni `render` es un `<button>` (usa `onClick`).
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el enlace: el `<Link>` de tu router (`render={<Link to="/altas" />}`). Las
   * clases se unen y los handlers corren los dos (primero el tuyo); `aria-current` y el estado apagado
   * no se negocian. Con `render` el `href` se ignora.
   */
  render?: KapiRender | undefined;
  /** El destino abre en una pestaña nueva (con aviso para lectores de pantalla). */
  newTab?: boolean | undefined;
  /** No elegible: se ve atenuado, no navega ni dispara `onClick` y sale del orden de tabulación. */
  disabled?: boolean | undefined;
  /** Ícono (lucide-react) antes del texto. */
  icon?: ReactNode | undefined;
  /** Aviso de atención al final: contador (0 no dibuja nada) o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /** Ref al elemento accionable (`<a>`, `<button>` o el de `render`). */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * El elemento accionable de la navegación, como el `NavLink` de reactstrap: `<a href>`, el `<Link>` del
 * router con `render`, o un `<button>` con `onClick`. Va dentro de un `KapiNavItem` en un `KapiNav`, pero
 * también se puede usar suelto en otro contenedor: sin `KapiNav` arriba no hay indicador ni clases por
 * parte, y el resto funciona igual.
 */
export function KapiNavLink({
  children,
  active = false,
  href,
  render,
  newTab,
  disabled,
  icon,
  badge,
  badgeTone,
  badgeLabel,
  labels,
  role,
  tabIndex,
  className,
  ref,
  ...rest
}: KapiNavLinkProps) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const nav = useNavContext();
  const remeasure = nav?.remeasure;
  // El indicador de `KapiNav` mide el enlace activo. Si el activo cambia sin que la raíz se re-dibuje
  // (un enlace que lee el router por su cuenta), se le avisa desde acá.
  useLayoutEffect(() => {
    remeasure?.();
  }, [active, remeasure]);

  const ownRole = role ?? (nav?.tablist ? "tab" : undefined);
  const isTab = ownRole === "tab";
  const linkSlot = slot(NAV_SLOTS, "link", nav?.classNames, active && "is-active", className);
  const classes = linkSlot.className ?? "";
  // Pestaña: `aria-selected` y tabindex móvil (la activa entra con Tab, las otras con las flechas).
  const tabProps = isTab
    ? { "aria-selected": active, tabIndex: tabIndex ?? (active ? 0 : -1) }
    : tabIndex === undefined
      ? {}
      : { tabIndex };
  const content = (
    <>
      {icon}
      {children}
      <KapiNavBadge value={badge} tone={badgeTone} label={badgeLabel} />
      {/* El espacio separa el texto del aviso en el nombre accesible («Ayuda (se abre…)»). */}
      {newTab && (
        <>
          {" "}
          <span className="kapi-sr-only">{link.newTab}</span>
        </>
      )}
    </>
  );

  if (href !== undefined || render !== undefined) {
    return renderNavLink({
      render,
      href,
      newTab,
      disabled,
      active: active && !isTab,
      className: classes,
      extra: {
        ...rest,
        ...(ownRole === undefined ? {} : { role: ownRole }),
        ...tabProps,
        "data-slot": linkSlot["data-slot"]
      },
      ref,
      children: content
    });
  }
  return (
    <button
      type="button"
      {...rest}
      ref={ref as Ref<HTMLButtonElement> | undefined}
      className={classes}
      data-slot={linkSlot["data-slot"]}
      role={ownRole}
      {...tabProps}
      aria-current={active && !isTab ? "page" : undefined}
      disabled={disabled || undefined}
    >
      {content}
    </button>
  );
}
