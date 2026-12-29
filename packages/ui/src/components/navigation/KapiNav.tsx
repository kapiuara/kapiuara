import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { ChevronDown, Search } from "lucide-react";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { useToneLook } from "../../hooks/useToneFamilies";
import { filterGroups, foldSearchText, searchTextOf } from "../groupSearchLogic";
import { KapiInput } from "../inputs/KapiInput";
import { scrollerOf } from "../layout/useStickyEdge";
import { useLabels } from "../locale/KapiLocaleProvider";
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

/** Grupo de enlaces de la forma agrupada de `KapiNav` (`groups`): un rótulo y sus enlaces. */
export type KapiNavGroup<Id extends string = string> = {
  /** Id único del grupo (es el que guardan `openGroupIds` y `defaultOpenGroupIds`). */
  id: string;
  /** Rótulo del grupo: la cabecera que lo pliega (con `collapsible`) o un título fijo. */
  label: ReactNode;
  /** Los enlaces del grupo, en orden. */
  items: readonly KapiNavEntry<Id>[];
};

/** Textos propios de `KapiNav` (clave `nav`): el buscador de la forma agrupada. */
export type KapiNavLabels = {
  /** Nombre accesible del buscador de `searchable`. */
  search: string;
  /** Texto de ayuda del buscador. */
  searchPlaceholder: string;
  /** Lo que se ve cuando la búsqueda no deja ningún enlace. */
  noResults: string;
};

export const DEFAULT_NAV_LABELS: KapiNavLabels = {
  search: "Buscar",
  searchPlaceholder: "Buscar…",
  noResults: "Nada coincide con la búsqueda."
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
  /**
   * Textos fijos: el aviso de pestaña nueva (clave compartida `link`) y el buscador de la forma
   * agrupada (clave `nav`: `search`, `searchPlaceholder`, `noResults`).
   */
  labels?: KapiLabelsOverride<KapiLinkLabels & KapiNavLabels> | undefined;
  /**
   * Clases por parte (`root`, `list`, `item`, `link`, `indicator`; en la forma agrupada además
   * `search`, `group`, `groupHead`, `groupLabel`, `groupCount`, `groupChevron` y `empty`). Se suman a
   * las propias, también en los hijos.
   */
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
  /** Sólo en la forma agrupada. */
  groups?: undefined;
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
  /** Sólo en la forma agrupada. */
  groups?: undefined;
};

/**
 * Forma agrupada: los enlaces en grupos con rótulo, siempre en vertical (un menú lateral largo). El
 * activo se marca sin indicador deslizante: fondo suave, filo al inicio y la tinta del `tone`.
 */
type KapiNavGroupsProps<Id extends string> = {
  /** Grupos de enlaces, en orden (forma agrupada). Excluye `items` y `children`. */
  groups: readonly KapiNavGroup<Id>[];
  /** Sólo en la forma corta. */
  items?: undefined;
  /** Sólo en la forma compuesta. */
  children?: undefined;
  /** Id del enlace de la página actual (`aria-current="page"`), como en la forma corta. */
  activeId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id del ítem elegido (los que no traen `href` ni `render`). */
  onSelect?: ((id: Id) => void) | undefined;
  /**
   * Cada grupo se pliega desde su cabecera (botón con `aria-expanded` y el número de enlaces). Sin
   * controlar, abre sólo el grupo del activo, y se abre solo cuando el activo entra a otro grupo.
   * Sin esto los rótulos son títulos fijos y todo queda a la vista.
   */
  collapsible?: boolean | undefined;
  /**
   * Un solo grupo abierto a la vez: abrir uno cierra el otro (el abierto también se puede cerrar) y, cada
   * vez que cambia el activo, queda abierto sólo su grupo, o ninguno si no está en uno. Con `collapsible`; para un menú largo. Si
   * `openGroupIds` o `defaultOpenGroupIds` traen varios, vale el primero. @default false
   */
  singleOpen?: boolean | undefined;
  /** Grupos abiertos (controlado). Con `collapsible`. */
  openGroupIds?: readonly string[] | undefined;
  /** Grupos abiertos al montar (sin controlar). Sin esto, el del activo. */
  defaultOpenGroupIds?: readonly string[] | undefined;
  /** Se llama con los grupos abiertos cuando el usuario pliega o despliega uno. */
  onOpenGroupIdsChange?: ((ids: string[]) => void) | undefined;
  /**
   * Buscador arriba de los grupos: filtra los enlaces de todos los grupos sin distinguir acentos ni
   * mayúsculas (sobre el `label` si es texto, si no sobre el `id`), muestra abiertos los grupos que
   * coinciden y avisa `labels.noResults` si no queda ninguno.
   */
  searchable?: boolean | undefined;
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
  (KapiNavItemsProps<Id> | KapiNavChildrenProps | KapiNavGroupsProps<Id>);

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
    groups,
    collapsible = false,
    singleOpen = false,
    openGroupIds,
    defaultOpenGroupIds,
    onOpenGroupIdsChange,
    searchable = false,
    activeId,
    onSelect,
    children,
    variant = "underline",
    orientation: orientationProp = "horizontal",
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
      groups?: readonly KapiNavGroup<Id>[] | undefined;
      collapsible?: boolean | undefined;
      singleOpen?: boolean | undefined;
      openGroupIds?: readonly string[] | undefined;
      defaultOpenGroupIds?: readonly string[] | undefined;
      onOpenGroupIdsChange?: ((ids: string[]) => void) | undefined;
      searchable?: boolean | undefined;
      activeId?: Id | null | undefined;
      onSelect?: ((id: Id) => void) | undefined;
      children?: ReactNode;
    };
  // La forma agrupada es siempre un menú vertical, y no lleva el indicador deslizante: los grupos se
  // pliegan y el buscador cambia la lista, así que el activo se pinta en el propio enlace.
  const grouped = groups !== undefined;
  const orientation: KapiNavOrientation = grouped ? "vertical" : orientationProp;
  // Una familia sin registrar vuelve como `undefined` (el primario) y avisa en desarrollo.
  const family = useToneLook("KapiNav", tone);
  const inBar = useContext(NavHostContext) === "bar" && orientation === "horizontal";
  const withIndicator = !grouped && navHasIndicator(variant);
  const tablist = !grouped && role === "tablist";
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
      role={grouped ? undefined : role}
      onKeyDown={handleKeyDown}
      {...slot(
        NAV_SLOTS,
        "root",
        classNames,
        ...navModifiers({ variant, orientation, size, justify, tone: family.tone }),
        inBar && "kapi-nav--in-bar",
        grouped && "kapi-nav--grouped",
        className
      )}
      {...(family.style || style ? { style: { ...family.style, ...style } } : {})}
      {...(tablist ? { "aria-orientation": orientation } : {})}
    >
      {withIndicator && (
        <span ref={indicatorRef} {...slot(NAV_SLOTS, "indicator", classNames)} aria-hidden="true" />
      )}
      <NavContext.Provider value={context}>
        {grouped ? (
          <NavGroups
            groups={groups}
            activeId={activeId}
            onSelect={onSelect}
            collapsible={collapsible}
            singleOpen={singleOpen}
            openGroupIds={openGroupIds}
            defaultOpenGroupIds={defaultOpenGroupIds}
            onOpenGroupIdsChange={onOpenGroupIdsChange}
            searchable={searchable}
            labels={labels}
            classNames={classNames}
          />
        ) : (
          <ul {...slot(NAV_SLOTS, "list", classNames)} role={tablist ? "none" : undefined}>
            {items
              ? items.map((item) => (
                  <EntryItem
                    key={item.id}
                    item={item}
                    activeId={activeId}
                    onSelect={onSelect}
                    labels={labels}
                  />
                ))
              : children}
          </ul>
        )}
      </NavContext.Provider>
    </nav>
  );
}

/** Un enlace de la forma corta o agrupada: su `<li>` con el `KapiNavLink`. */
function EntryItem<Id extends string>({
  item,
  activeId,
  onSelect,
  labels
}: {
  item: KapiNavEntry<Id>;
  activeId: Id | null | undefined;
  onSelect: ((id: Id) => void) | undefined;
  labels: KapiLabelsOverride<KapiLinkLabels> | undefined;
}) {
  const isLink = item.href !== undefined || item.render !== undefined;
  return (
    <KapiNavItem>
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
}

/** El cuerpo de la forma agrupada: buscador, grupos (plegables o con título fijo) y aviso vacío. */
function NavGroups<Id extends string>({
  groups,
  activeId,
  onSelect,
  collapsible,
  singleOpen,
  openGroupIds,
  defaultOpenGroupIds,
  onOpenGroupIdsChange,
  searchable,
  labels,
  classNames
}: {
  groups: readonly KapiNavGroup<Id>[];
  activeId: Id | null | undefined;
  onSelect: ((id: Id) => void) | undefined;
  collapsible: boolean;
  singleOpen: boolean;
  openGroupIds: readonly string[] | undefined;
  defaultOpenGroupIds: readonly string[] | undefined;
  onOpenGroupIdsChange: ((ids: string[]) => void) | undefined;
  searchable: boolean;
  labels: KapiLabelsOverride<KapiLinkLabels & KapiNavLabels> | undefined;
  classNames: KapiNavClassNames | undefined;
}) {
  const text = useLabels("nav", DEFAULT_NAV_LABELS, labels);
  const uid = useId();
  const [query, setQuery] = useState("");
  const activeGroup =
    activeId == null ? undefined : groups.find((g) => g.items.some((i) => i.id === activeId))?.id;
  const [openIds, setOpen, setOpenSilently] = useControllableState<readonly string[], string[]>(
    openGroupIds,
    () => defaultOpenGroupIds ?? (activeGroup === undefined ? [] : [activeGroup]),
    onOpenGroupIdsChange
  );
  const open = singleOpen ? openIds.slice(0, 1) : openIds;
  // Sin controlar, el grupo del activo se abre solo cuando el activo entra a él. Con `singleOpen`, cada vez
  // que cambia el activo queda abierto sólo su grupo (o ninguno, si no está en uno): abrir otro grupo cerró
  // el suyo, y si no se reabriera el activo quedaría oculto. Al montar manda `defaultOpenGroupIds`.
  const lastActive = useRef(activeId);
  useEffect(() => {
    const changed = lastActive.current !== activeId;
    lastActive.current = activeId;
    if (singleOpen) {
      if (changed) setOpenSilently(activeGroup === undefined ? [] : [activeGroup]);
    } else if (activeGroup !== undefined)
      setOpenSilently((prev) => (prev.includes(activeGroup) ? prev : [...prev, activeGroup]));
  }, [activeId, activeGroup, singleOpen, setOpenSilently]);

  // Al abrir un grupo se cierra el de más arriba y todo sube: se corre el scroll lo mismo, así la cabecera
  // tocada no se escapa del dedo ni del puntero.
  const held = useRef<{ head: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!held.current) return;
    const { head, top } = held.current;
    held.current = null;
    const moved = head.getBoundingClientRect().top - top;
    const scroller = scrollerOf(head) ?? head.ownerDocument.scrollingElement;
    if (scroller && moved !== 0) scroller.scrollTop += moved;
  });

  const searching = foldSearchText(query) !== "";
  const shown = filterGroups(groups, query, (item) => searchTextOf(item.label, item.id));
  const toggle = (id: string, head: HTMLElement) => {
    if (open.includes(id)) return setOpen(open.filter((g) => g !== id));
    if (singleOpen) held.current = { head, top: head.getBoundingClientRect().top };
    setOpen(singleOpen ? [id] : [...open, id]);
  };

  return (
    <>
      {searchable && (
        <div {...slot(NAV_SLOTS, "search", classNames)}>
          <KapiInput
            type="search"
            size="sm"
            aria-label={text.search}
            placeholder={text.searchPlaceholder}
            spellCheck={false}
            startIcon={<Search />}
            clearable
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery("")}
          />
        </div>
      )}
      {shown.map((group) => {
        // Buscando, los grupos que coinciden se ven abiertos sin tocar los que el usuario abrió.
        const expanded = !collapsible || searching || open.includes(group.id);
        const headId = `${uid}-${group.id}-head`;
        const listId = `${uid}-${group.id}-list`;
        return (
          <div key={group.id} {...slot(NAV_SLOTS, "group", classNames)}>
            {collapsible ? (
              <button
                type="button"
                id={headId}
                {...slot(NAV_SLOTS, "groupHead", classNames)}
                aria-expanded={expanded}
                aria-controls={expanded ? listId : undefined}
                onClick={(event) => toggle(group.id, event.currentTarget)}
              >
                <span {...slot(NAV_SLOTS, "groupLabel", classNames)}>{group.label}</span>{" "}
                <span {...slot(NAV_SLOTS, "groupCount", classNames)}>{group.items.length}</span>
                <ChevronDown {...slot(NAV_SLOTS, "groupChevron", classNames)} size={16} aria-hidden="true" />
              </button>
            ) : (
              <div id={headId} {...slot(NAV_SLOTS, "groupHead", classNames)}>
                <span {...slot(NAV_SLOTS, "groupLabel", classNames)}>{group.label}</span>
              </div>
            )}
            {expanded && (
              <ul {...slot(NAV_SLOTS, "list", classNames)} id={listId} aria-labelledby={headId}>
                {group.items.map((item) => (
                  <EntryItem
                    key={item.id}
                    item={item}
                    activeId={activeId}
                    onSelect={onSelect}
                    labels={labels}
                  />
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {/* Montado siempre: se anuncia el texto que cambia, no una región que aparece ya escrita. */}
      {searchable && (
        <p {...slot(NAV_SLOTS, "empty", classNames)} role="status">
          {searching && shown.length === 0 ? text.noResults : null}
        </p>
      )}
    </>
  );
}
