import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import type { KapiTone } from "../tone";
import { KapiNavBadge } from "./KapiNavBadge";
import { navBadgeA11yText, navBadgeView, type KapiNavBadgeValue } from "./navBadgeLogic";
import { renderNavLink } from "./navLink";
import { bottomNavClasses, type KapiBottomNavHideFrom, type KapiBottomNavPosition } from "./bottomNavLogic";
import { BOTTOM_NAV_SLOTS } from "./bottomNavSlots";
import "./KapiBottomNav.css";

export type { KapiBottomNavHideFrom, KapiBottomNavPosition } from "./bottomNavLogic";

/** Textos fijos de `KapiBottomNav` (clave `bottomNav` del registro). */
export type KapiBottomNavLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_BOTTOM_NAV_LABELS: KapiBottomNavLabels = { navigation: "Navegación principal" };

/** Partes de `KapiBottomNav` que acepta `classNames`. */
export type KapiBottomNavClassNames = {
  [P in keyof (typeof BOTTOM_NAV_SLOTS)["parts"] & string]?: string | undefined;
};

/** Un destino de la barra inferior. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiBottomNavItem<Id extends string = string> = {
  /** Id único del destino (es el `activeId` cuando es la página actual). */
  id: Id;
  /** Etiqueta corta, una palabra si se puede: va bajo el ícono, en una sola línea. */
  label: ReactNode;
  /** Ícono (lucide-react), arriba de la etiqueta. */
  icon: ReactNode;
  /**
   * Destino nativo: un `<a href>` que navega con carga completa. Para navegar sin recargar con tu
   * router, `render`. Sin `href` ni `render` el destino es un `<button>` que llama a `onSelect`.
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el destino: el `<Link>` de tu router (`render: <Link to="/apps" />`). Las
   * clases se unen y los handlers corren los dos (primero el tuyo); `aria-current` no se negocia. Con
   * `render` el `href` se ignora y `onSelect` NO se llama.
   */
  render?: KapiRender | undefined;
  /** El destino abre en una pestaña nueva (con aviso para lectores de pantalla). */
  newTab?: boolean | undefined;
  /** Destino no elegible: atenuado, no navega y sale del orden de tabulación. */
  disabled?: boolean | undefined;
  /** Aviso sobre la esquina del ícono: contador (0 no dibuja nada) o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge`. @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 novedades"); sin él se lee el número. */
  badgeLabel?: string | undefined;
};

/** Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<nav>`. */
export type KapiBottomNavProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> & {
  /** Destinos, en orden. Pensada para 3 a 5: cada uno se reparte el ancho por igual. */
  items: readonly KapiBottomNavItem<Id>[];
  /**
   * Id del destino de la página actual: `aria-current="page"` y el aspecto de activo. La app es la
   * dueña (normalmente sale del router).
   */
  activeId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id elegido. Sólo en los destinos sin `href` ni `render` (los que son botones). */
  onSelect?: ((id: Id) => void) | undefined;
  /**
   * Desde qué ancho se oculta: `sm` (481px) · `md` (769px, donde la cáscara deja de ser celular) ·
   * `lg` (1025px) · `false` (nunca). Con la barra oculta, `--kapi-bottomnav-space` vuelve a 0.
   * @default "md"
   */
  hideFrom?: KapiBottomNavHideFrom | undefined;
  /**
   * `fixed`: pegada al borde inferior de la ventana, con el área segura del celular; el contenido
   * reserva su lugar con `padding-bottom: var(--kapi-bottomnav-space, 0px)`. Va FUERA de una zona
   * que scrollea con contención (`container-type`, `transform`), que anclaría la barra a esa zona.
   * `sticky`: pegada al fondo de su propio contenedor que scrollea, al final del contenido, sin
   * taparlo nunca.
   * @default "fixed"
   */
  position?: KapiBottomNavPosition | undefined;
  /** Textos fijos (`navigation`; el aviso de pestaña nueva sale de la clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiBottomNavLabels & KapiLinkLabels> | undefined;
  /** Clases por parte (`root`, `list`, `item`, `link`, `icon`, `label`). Se suman a las propias. */
  classNames?: KapiBottomNavClassNames | undefined;
  /** Ref al `<nav>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * Navegación inferior del celular: una barra con 3 a 5 destinos, ícono arriba y etiqueta corta
 * abajo, el activo resaltado (sin indicador que se desliza). Fija abajo con el área segura y oculta
 * desde `hideFrom`; mientras se ve, la raíz `.kapi` expone `--kapi-bottomnav-space` para que el
 * contenido que scrollea reserve su alto y el final no quede tapado. Es independiente del riel: para
 * la cáscara con `KapiRail`, el riel ya se vuelve barra inferior solo.
 */
export function KapiBottomNav<Id extends string = string>({
  items,
  activeId,
  onSelect,
  hideFrom = "md",
  position = "fixed",
  labels,
  className,
  classNames,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: KapiBottomNavProps<Id>) {
  const tx = useLabels("bottomNav", DEFAULT_BOTTOM_NAV_LABELS, labels);
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  return (
    <nav
      {...rest}
      ref={ref}
      aria-label={ariaLabel ?? tx.navigation}
      {...slot(BOTTOM_NAV_SLOTS, "root", classNames, bottomNavClasses({ hideFrom, position, className }))}
    >
      <ul {...slot(BOTTOM_NAV_SLOTS, "list", classNames)}>
        {items.map((item) => {
          const active = activeId != null && item.id === activeId;
          const badgeText =
            navBadgeView(item.badge) === null ? null : navBadgeA11yText(item.badge, item.badgeLabel);
          const linkSlot = slot(BOTTOM_NAV_SLOTS, "link", classNames, active && "is-active");
          const content = (
            <>
              <span {...slot(BOTTOM_NAV_SLOTS, "icon", classNames)} aria-hidden="true">
                {item.icon}
                <KapiNavBadge value={item.badge} tone={item.badgeTone} placement="corner" announce={false} />
              </span>
              <span {...slot(BOTTOM_NAV_SLOTS, "label", classNames)}>{item.label}</span>
              {/* El aviso accesible va DESPUÉS de la etiqueta y fuera del ícono, que es `aria-hidden`:
                  el nombre queda «Apps 3 novedades», no al revés. */}
              {badgeText !== null && (
                <>
                  {" "}
                  <span className="kapi-sr-only">{badgeText}</span>
                </>
              )}
              {item.newTab && (
                <>
                  {" "}
                  <span className="kapi-sr-only">{link.newTab}</span>
                </>
              )}
            </>
          );
          return (
            <li key={item.id} {...slot(BOTTOM_NAV_SLOTS, "item", classNames)}>
              {item.href !== undefined || item.render !== undefined ? (
                renderNavLink({
                  render: item.render,
                  href: item.href,
                  newTab: item.newTab,
                  disabled: item.disabled,
                  active,
                  className: linkSlot.className ?? "",
                  extra: { "data-slot": linkSlot["data-slot"] },
                  children: content
                })
              ) : (
                <button
                  type="button"
                  {...linkSlot}
                  aria-current={active ? "page" : undefined}
                  disabled={item.disabled || undefined}
                  onClick={() => onSelect?.(item.id)}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
