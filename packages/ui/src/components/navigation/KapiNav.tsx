import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { useToneLook } from "../../hooks/useToneFamilies";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiTone, KapiToneName } from "../tone";
import { KapiNavBadge } from "./KapiNavBadge";
import type { KapiNavBadgeValue } from "./navBadgeLogic";
import { renderNavLink } from "./navLink";
import {
  navHasIndicator,
  navModifiers,
  type KapiNavJustify,
  type KapiNavOrientation,
  type KapiNavSize,
  type KapiNavVariant
} from "./navLogic";
import { NAV_SLOTS } from "./navSlots";
import "./navigation.css";
import "./KapiNav.css";

export type { KapiNavJustify, KapiNavOrientation, KapiNavSize, KapiNavVariant } from "./navLogic";

/** Enlace de `KapiNav`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiNavItem<Id extends string = string> = {
  /** Id único del enlace (es el `activeId` cuando es la página actual). */
  id: Id;
  /** Texto visible del enlace. */
  label: ReactNode;
  /** Ícono (lucide-react) antes del texto. */
  icon?: ReactNode | undefined;
  /**
   * Destino nativo: dibuja un `<a href>` que navega con carga completa de página. Para navegar sin
   * recargar con tu router, `render`. Sin `href` ni `render` el ítem es un `<button>` que llama a
   * `onSelect`.
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el enlace: el `<Link>` de tu router (`render: <Link to="/altas" />`). Las
   * clases se unen y los handlers corren los dos (primero el tuyo); `aria-current` y el estado
   * apagado no se negocian. Con `render` el `href` se ignora y `onSelect` NO se llama: el enlace navega
   * solo y la ruta decide el activo.
   */
  render?: KapiRender | undefined;
  /** El destino abre en una pestaña nueva (con aviso para lectores de pantalla). */
  newTab?: boolean | undefined;
  /** Enlace no elegible: se ve atenuado, no navega y sale del orden de tabulación. */
  disabled?: boolean | undefined;
  /** Aviso de atención al final: contador (0 no dibuja nada) o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
};

/** Partes de `KapiNav` que acepta `classNames`. */
export type KapiNavClassNames = KapiClassNames<"nav">;

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<nav>`. `Id` se infiere de
 * `items`, sin escribir el argumento de tipo.
 */
export type KapiNavProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> & {
  /** Enlaces, en orden. */
  items: readonly KapiNavItem<Id>[];
  /**
   * Id del enlace de la página actual: lleva `aria-current="page"` y el aspecto de activo. La app es
   * la dueña (normalmente sale del router); sin él no hay ninguno marcado.
   */
  activeId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id del ítem elegido. Sólo en los ítems sin `href` ni `render` (los que son botones). */
  onSelect?: ((id: Id) => void) | undefined;
  /**
   * Aspecto: `underline` (barra bajo el activo) · `pills` (píldora llena) · `tabs` (pestañas con
   * borde, sobre el contenido). La barra y la píldora se deslizan de un enlace a otro.
   * @default "underline"
   */
  variant?: KapiNavVariant | undefined;
  /** `horizontal` (barra superior, se parte en renglones si no entra) o `vertical` (menú lateral). @default "horizontal" */
  orientation?: KapiNavOrientation | undefined;
  /** Escala de los enlaces: `sm` · `md` · `lg`. @default "md" */
  size?: KapiNavSize | undefined;
  /**
   * Color del activo y de la barra o la píldora: un `KapiTone` o una familia propia de la app
   * (`toneFamilies`).
   * @default "primary"
   */
  tone?: KapiToneName | undefined;
  /** Reparto del ancho en horizontal: `start` · `center` · `end` · `fill` · `justified`. @default "start" */
  justify?: KapiNavJustify | undefined;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /** Clases por parte (`root`, `list`, `item`, `link`, `indicator`). Se suman a las propias, no las reemplazan. */
  classNames?: KapiNavClassNames | undefined;
  /** Ref al `<nav>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * Navegación de enlaces (barra superior o menú lateral) con tres aspectos al estilo del `nav` de
 * Bootstrap: `underline`, `pills` y `tabs`. Es una lista de enlaces en un `<nav>`, no un `tablist`:
 * el activo lleva `aria-current="page"` y se recorre con Tab. Para pestañas que cambian un panel
 * de la misma página, `KapiTabs`. Plegar la barra en un menú en pantallas chicas es de la app.
 */
export function KapiNav<Id extends string = string>({
  items,
  activeId,
  onSelect,
  variant = "underline",
  orientation = "horizontal",
  size = "md",
  tone,
  justify = "start",
  labels,
  className,
  classNames,
  style,
  ref,
  ...rest
}: KapiNavProps<Id>) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  // Una familia sin registrar vuelve como `undefined` (el primario) y avisa en desarrollo.
  const family = useToneLook("KapiNav", tone);
  const withIndicator = navHasIndicator(variant);
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLElement>({
    active: withIndicator ? (activeId ?? null) : null,
    deps: [items, variant, orientation, size, justify],
    findActive: (root) => root.querySelector<HTMLElement>(".kapi-nav__link.is-active")
  });
  const rootRef = useMergedRefs(containerRef, ref);

  return (
    <nav
      {...rest}
      ref={rootRef}
      {...slot(
        NAV_SLOTS,
        "root",
        classNames,
        ...navModifiers({ variant, orientation, size, justify, tone: family.tone }),
        className
      )}
      {...(family.style || style ? { style: { ...family.style, ...style } } : {})}
    >
      {withIndicator && (
        <span ref={indicatorRef} {...slot(NAV_SLOTS, "indicator", classNames)} aria-hidden="true" />
      )}
      <ul {...slot(NAV_SLOTS, "list", classNames)}>
        {items.map((item) => {
          const active = activeId != null && item.id === activeId;
          const linkSlot = slot(NAV_SLOTS, "link", classNames, active && "is-active");
          const content = (
            <>
              {item.icon}
              {item.label}
              <KapiNavBadge value={item.badge} tone={item.badgeTone} label={item.badgeLabel} />
              {/* El espacio separa el texto del aviso en el nombre accesible («Ayuda (se abre…)»). */}
              {item.newTab && (
                <>
                  {" "}
                  <span className="kapi-sr-only">{link.newTab}</span>
                </>
              )}
            </>
          );
          const isLink = item.href !== undefined || item.render !== undefined;
          return (
            <li key={item.id} {...slot(NAV_SLOTS, "item", classNames)}>
              {isLink ? (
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
