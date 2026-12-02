import {
  useContext,
  useMemo,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { useToneLook } from "../../hooks/useToneFamilies";
import type { KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiTone, KapiToneName } from "../tone";
import { KapiNavItem } from "./KapiNavItem";
import { KapiNavLink } from "./KapiNavLink";
import type { KapiNavBadgeValue } from "./navBadgeLogic";
import { NavContext, NavHostContext, type NavContextValue } from "./navContext";
import {
  navHasIndicator,
  navModifiers,
  navTabTarget,
  type KapiNavJustify,
  type KapiNavOrientation,
  type KapiNavSize,
  type KapiNavVariant
} from "./navLogic";
import { NAV_SLOTS } from "./navSlots";
import "./navigation.css";
import "./KapiNav.css";

export type { KapiNavJustify, KapiNavOrientation, KapiNavSize, KapiNavVariant } from "./navLogic";

/**
 * Enlace de la forma corta de `KapiNav` (`items`). `Id` acota los ids (p. ej. una unión de literales).
 * Cada uno se dibuja como un `KapiNavItem` con su `KapiNavLink`.
 */
export type KapiNavEntry<Id extends string = string> = {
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

type KapiNavOwnProps = {
  /**
   * Aspecto: `underline` (barra bajo el activo) · `pills` (píldora llena) · `tabs` (pestañas con
   * borde, sobre el contenido). La barra y la píldora se deslizan de un enlace a otro.
   * @default "underline"
   */
  variant?: KapiNavVariant | undefined;
  /** `horizontal` (barra superior, se parte en renglones si no entra) o `vertical` (menú lateral). @default "horizontal" */
  orientation?: KapiNavOrientation | undefined;
  /** Escala de los enlaces: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiNavSize | undefined;
  /**
   * Color del activo y de la barra o la píldora: un `KapiTone` o una familia propia de la app
   * (`toneFamilies`).
   * @default "primary"
   */
  tone?: KapiToneName | undefined;
  /** Reparto del ancho en horizontal: `start` · `center` · `end` · `fill` · `justified`. @default "start" */
  justify?: KapiNavJustify | undefined;
  /** Textos fijos de la forma corta (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /** Clases por parte (`root`, `list`, `item`, `link`, `indicator`). Se suman a las propias, también en los hijos. */
  classNames?: KapiNavClassNames | undefined;
  /** Ref al `<nav>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
};

/** Forma compuesta: `KapiNavItem` + `KapiNavLink` como hijos (el activo lo marca `active` en cada enlace). */
type KapiNavChildrenProps = {
  /** `KapiNavItem` con su `KapiNavLink` (o lo que haga falta dentro de cada `<li>`). Excluye `items`. */
  children: ReactNode;
  /** Sólo con `items`. */
  items?: undefined;
  /** Sólo con `items`: en la forma compuesta el activo es la prop `active` de cada `KapiNavLink`. */
  activeId?: undefined;
  /** Sólo con `items`: en la forma compuesta cada `KapiNavLink` lleva su `onClick`. */
  onSelect?: undefined;
};

/** Forma corta: un arreglo de enlaces. */
type KapiNavItemsProps<Id extends string> = {
  /** Enlaces, en orden (forma corta). Excluye `children`. */
  items: readonly KapiNavEntry<Id>[];
  /** Sólo en la forma compuesta. */
  children?: undefined;
  /**
   * Id del enlace de la página actual: lleva `aria-current="page"` y el aspecto de activo. La app es
   * la dueña (normalmente sale del router); sin él no hay ninguno marcado.
   */
  activeId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id del ítem elegido. Sólo en los ítems sin `href` ni `render` (los que son botones). */
  onSelect?: ((id: Id) => void) | undefined;
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `role`, `data-*`…) van al `<nav>`. Dos formas que no
 * se mezclan (el tipo rechaza las dos juntas): `items` (corta, `Id` inferido sin escribir el argumento
 * de tipo) o `children` con `KapiNavItem` + `KapiNavLink` (compuesta, como el `Nav` de reactstrap).
 */
export type KapiNavProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> &
  KapiNavOwnProps &
  (KapiNavItemsProps<Id> | KapiNavChildrenProps);

/**
 * Navegación de enlaces (barra superior o menú lateral) con tres aspectos al estilo del `nav` de
 * Bootstrap: `underline`, `pills` y `tabs`. Es un contenedor, como el `Nav` de reactstrap: adentro van
 * `KapiNavItem` + `KapiNavLink`, y `items` queda como forma corta. Por defecto es una lista de enlaces
 * en un `<nav>`, no un `tablist`: el activo lleva `aria-current="page"` y se recorre con Tab. Con
 * `role="tablist"` los enlaces pasan a ser pestañas (`aria-selected`, flechas); para pestañas que
 * cambian un panel de la misma página, `KapiTabs` ya trae los paneles. Plegar la barra en un menú en
 * pantallas chicas es de la app.
 */
export function KapiNav<Id extends string = string>(props: KapiNavProps<Id>) {
  const {
    items,
    activeId,
    onSelect,
    children,
    variant = "underline",
    orientation = "horizontal",
    size = "md",
    tone,
    justify = "start",
    labels,
    className,
    classNames,
    style,
    role,
    onKeyDown,
    ref,
    ...rest
  } = props as KapiNavOwnProps &
    Omit<HTMLAttributes<HTMLElement>, "children" | "onSelect"> & {
      items?: readonly KapiNavEntry<Id>[] | undefined;
      activeId?: Id | null | undefined;
      onSelect?: ((id: Id) => void) | undefined;
      children?: ReactNode;
    };
  // Una familia sin registrar vuelve como `undefined` (el primario) y avisa en desarrollo.
  const family = useToneLook("KapiNav", tone);
  const inBar = useContext(NavHostContext) === "bar" && orientation === "horizontal";
  const withIndicator = navHasIndicator(variant);
  const tablist = role === "tablist";
  const { containerRef, indicatorRef, remeasure } = useSlidingIndicator<HTMLElement>({
    // Con hijos la raíz no sabe cuál es el activo: lo busca en el DOM (`.is-active`) y cada enlace
    // avisa cuando cambia (`remeasure` por contexto).
    active: withIndicator ? (items ? (activeId ?? null) : "children") : null,
    deps: [items, children, variant, orientation, size, justify],
    findActive: (root) => root.querySelector<HTMLElement>(".kapi-nav__link.is-active")
  });
  const rootRef = useMergedRefs(containerRef, ref);
  const context = useMemo<NavContextValue>(
    () => ({ classNames, tablist, remeasure }),
    [classNames, tablist, remeasure]
  );

  // Pestañas: las flechas mueven el foco entre los enlaces (activar sigue siendo Enter o clic).
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (!tablist || event.defaultPrevented) return;
    const links = [...event.currentTarget.querySelectorAll<HTMLElement>(".kapi-nav__link")];
    const current = links.indexOf(event.target as HTMLElement);
    if (current < 0) return;
    const off = links.map((l) => l.matches(":disabled, [aria-disabled='true']"));
    const target = navTabTarget(logicalKeyOf(event), current, off, orientation);
    if (target === null) return;
    event.preventDefault();
    links[target]?.focus();
  };

  return (
    <nav
      {...rest}
      ref={rootRef}
      role={role}
      onKeyDown={handleKeyDown}
      {...slot(
        NAV_SLOTS,
        "root",
        classNames,
        ...navModifiers({ variant, orientation, size, justify, tone: family.tone }),
        inBar && "kapi-nav--in-bar",
        className
      )}
      {...(family.style || style ? { style: { ...family.style, ...style } } : {})}
      {...(tablist ? { "aria-orientation": orientation } : {})}
    >
      {withIndicator && (
        <span ref={indicatorRef} {...slot(NAV_SLOTS, "indicator", classNames)} aria-hidden="true" />
      )}
      <NavContext.Provider value={context}>
        <ul {...slot(NAV_SLOTS, "list", classNames)} role={tablist ? "none" : undefined}>
          {items
            ? items.map((item) => {
                const isLink = item.href !== undefined || item.render !== undefined;
                return (
                  <KapiNavItem key={item.id}>
                    <KapiNavLink
                      active={activeId != null && item.id === activeId}
                      href={item.href}
                      render={item.render}
                      newTab={item.newTab}
                      disabled={item.disabled}
                      icon={item.icon}
                      badge={item.badge}
                      badgeTone={item.badgeTone}
                      badgeLabel={item.badgeLabel}
                      labels={labels}
                      {...(isLink ? {} : { onClick: () => onSelect?.(item.id) })}
                    >
                      {item.label}
                    </KapiNavLink>
                  </KapiNavItem>
                );
              })
            : children}
        </ul>
      </NavContext.Provider>
    </nav>
  );
}
