import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { KapiContextSlot, type KapiContextSlotProps } from "../layout/KapiContextSlot";
import {
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList,
  KapiPanelSearch
} from "../layout/KapiPanelParts";
import { useControllableState } from "../../hooks/useControllableState";
import { revealInScroller } from "../../hooks/revealInScroller";
import { useHydrated } from "../../hooks/useHydrated";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { PANEL_LIST_SLOTS } from "../layout/panelListSlots";
import { scrollerOf } from "../layout/useStickyEdge";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { KapiPanelGroup, type KapiPanelGroupItem } from "./KapiPanelGroup";
import { useKapiPanelMini } from "./panelMini";
import type { KapiNavNode } from "./navModel";
import { deriveNav, panelRuns } from "./navModelLogic";
import { defaultPanelOpen } from "./navPanelOpen";
import { searchNav } from "./navSearchLogic";

/** Textos del buscador de `KapiNavPanel` (`searchable`). */
export type KapiNavPanelLabels = {
  /** Texto del campo; también es su nombre accesible. */
  searchPlaceholder: string;
  /** Sin coincidencias. */
  noResults: string;
};

export const DEFAULT_NAV_PANEL_LABELS: KapiNavPanelLabels = {
  searchPlaceholder: "Buscar en el menú…",
  noResults: "Nada coincide con la búsqueda."
};

/** Props de `KapiNavPanel`: las de `KapiContextSlot` (con `title` opcional) más el árbol. */
export type KapiNavPanelProps<Id extends string = string> = Omit<KapiContextSlotProps, "title"> & {
  /** Árbol de navegación: el panel dibuja los hijos del ítem del rail activo. */
  tree: ReadonlyArray<KapiNavNode<Id>>;
  /** Id actual (normalmente de la URL): de él salen el ítem activo y los grupos abiertos. */
  currentId?: NoInfer<Id> | null | undefined;
  /** Se llama con el id elegido (no con los enlaces: ni `href` ni `render`, que navegan solos). */
  onSelect?: ((id: Id) => void) | undefined;
  /** Título del panel. @default la etiqueta del ítem del rail activo */
  title?: ReactNode;
  /** Etiqueta sobre la lista (`KapiPanelLabel`), p. ej. "Secciones". */
  listLabel?: ReactNode;
  /**
   * Un `currentId` con hijos (un área o un grupo) se resuelve a su primera hoja. Con `false` marca
   * sólo el área: ningún ítem del panel queda activo (el grupo, si lo es, se abre). @default true
   */
  resolveToLeaf?: boolean | undefined;
  /**
   * En el celular (drawer), cerrar el panel al elegir un ítem dentro del mismo panel, también al volver a
   * tocar el activo (botón o enlace: un enlace activo cierra sin llamar a `onSelect`). @default true
   */
  closeOnSelect?: boolean | undefined;
  /**
   * Los ítems con ícono pasan un texto largo a dos líneas en vez de recortarlo (ver `wrap` de
   * `KapiPanelItem`). Sin esto, el texto recortado muestra el nombre completo al pasar el mouse.
   */
  wrapLabels?: boolean | undefined;
  /**
   * Buscador fijo arriba de la lista. Busca en TODO el árbol, no sólo en el área abierta: por la etiqueta,
   * las `keywords` del nodo y el nombre de su área o grupo. Enter va al primer resultado y Escape vacía la
   * búsqueda. Ocupa el lugar de `tools`. @default false
   */
  searchable?: boolean | undefined;
  /** Textos del buscador (clave `navPanel` del idioma). */
  searchLabels?: KapiLabelsOverride<KapiNavPanelLabels> | undefined;
  /** Contenido extra debajo de la lista (filtros, ayudas). No se ve mientras se busca. */
  children?: ReactNode;
};

/** Subítem de un grupo desde un nodo (los niveles más hondos que 2 no se dibujan). */
const toGroupItem = <Id extends string>(node: KapiNavNode<Id>): KapiPanelGroupItem<Id> => ({
  id: node.id,
  label: node.label,
  icon: node.icon,
  href: node.href,
  render: node.render,
  badge: node.badge,
  badgeTone: node.badgeTone,
  badgeLabel: node.badgeLabel,
  disabled: node.disabled
});

/**
 * Los tramos del panel (grupos e ítems sueltos) dentro de UNA lista con UN indicador: así la píldora
 * viaja de un grupo a otro en vez de apagarse en uno y aparecer de golpe en el otro. Toma el `gap`
 * del panel para que el espacio entre tramos no cambie. En modo mini cada tramo queda como estaba:
 * la tira tiene sus propias reglas de qué hijo directo se ve.
 */
const PanelTrack = ({
  active,
  onClick,
  children,
  ref
}: {
  ref: Ref<HTMLDivElement>;
  active: string | null;
  onClick: (event: MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) => {
  const { mini } = useKapiPanelMini();
  if (mini) return <>{children}</>;
  return (
    // Sin `gap` propio: ítems y grupos del panel son UNA lista, con el ritmo de `.kapi-ctxlist` (2px).
    // Con `gap: inherit` heredaba los 13px del panel y un grupo quedaba ~12px más lejos que un ítem.
    <CtxSlidingList
      host
      ref={ref}
      active={active}
      onClick={onClick}
      slots={{
        list: slot(PANEL_LIST_SLOTS, "root"),
        indicator: slot(PANEL_LIST_SLOTS, "indicator")
      }}
    >
      {children}
    </CtxSlidingList>
  );
};

/**
 * Panel de navegación dibujado desde el árbol: los hijos del ítem del rail activo, con los nodos con
 * hijos como `KapiPanelGroup` (abiertos si contienen el actual) y los demás como `KapiPanelItem`. No
 * dibuja nada si el ítem del rail no tiene hijos. Profundidad: rail → ítem o grupo → subítem.
 */
export const KapiNavPanel = <Id extends string = string>({
  tree,
  currentId,
  onSelect,
  title,
  listLabel,
  closeOnSelect = true,
  wrapLabels = false,
  resolveToLeaf = true,
  searchable = false,
  searchLabels,
  tools,
  children,
  open,
  defaultOpen,
  onOpenChange,
  ...rest
}: KapiNavPanelProps<Id>) => {
  const nav = deriveNav(tree, currentId, { resolveToLeaf });
  const mobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const hydrated = useHydrated();
  // Controlado hacia el slot para poder cerrar el drawer; arranca como el propio slot.
  const [isOpen, setOpen] = useControllableState(
    open,
    () => defaultOpen ?? defaultPanelOpen(hydrated),
    onOpenChange
  );

  // Elegir otro ítem DENTRO del mismo panel cierra el drawer, también si fue un enlace o el router.
  // Cambiar de ítem del rail no: ese cambio es el que lo abre.
  const prev = useRef({ railId: nav.railId, leafId: nav.leafId });
  useEffect(() => {
    const before = prev.current;
    prev.current = { railId: nav.railId, leafId: nav.leafId };
    if (mobile && closeOnSelect && before.railId === nav.railId && before.leafId !== nav.leafId)
      setOpen(false);
  }, [nav.railId, nav.leafId, mobile, closeOnSelect, setOpen]);

  const tx = useLabels("navPanel", DEFAULT_NAV_PANEL_LABELS, searchLabels);
  const [query, setQuery] = useState("");
  // Ir a otra página por fuera del panel (el rail, un enlace) también termina la búsqueda.
  const [searchLeaf, setSearchLeaf] = useState(nav.leafId);
  if (searchLeaf !== nav.leafId) {
    setSearchLeaf(nav.leafId);
    setQuery("");
  }
  const searching = searchable && query.trim() !== "";
  const listRef = useRef<HTMLDivElement>(null);

  // El ítem actual queda a la vista: al entrar por un enlace a uno del final, la lista arrancaba arriba y
  // no se veía dónde estabas. Mueve sólo el panel, nunca la página.
  useEffect(() => {
    if (searching || !isOpen) return;
    const item = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[aria-current="page"]') ?? []
    ).find((el) => el.closest("[inert]") === null);
    const scroller = item ? scrollerOf(item) : null;
    if (item && scroller?.closest(".kapi-ctxslot")) revealInScroller(item, scroller, item.offsetHeight);
  }, [nav.leafId, isOpen, searching]);

  if (!nav.panel) return null;
  const select = (id: Id) => {
    onSelect?.(id);
    if (mobile && closeOnSelect && id === nav.leafId) setOpen(false);
  };
  const [, firstLevel, secondLevel] = nav.path;
  // Tocar el ítem ACTIVO no cambia la hoja, así que el efecto de arriba no se entera; con un botón lo
  // cierra `select`, pero un enlace (`href`/`render`) no tiene handler propio: el rail deja al usuario
  // en la primera hoja y volver a tocarla dejaba el drawer abierto. Se mira el clic en la lista: si cae
  // en el ítem marcado como actual, se cierra (sin llamar a `onSelect`: un enlace navega solo).
  const closeOnActive = (event: MouseEvent<HTMLDivElement>) => {
    if (!mobile || !closeOnSelect) return;
    const target = event.target instanceof Element ? event.target : null;
    const hit = target?.closest('[aria-current="page"]');
    if (hit && event.currentTarget.contains(hit)) setOpen(false);
  };

  const renderItem = (node: KapiNavNode<Id>, active: boolean) => (
    <KapiPanelItem
      key={node.id}
      active={active}
      icon={node.icon}
      badge={node.badge}
      badgeTone={node.badgeTone}
      badgeLabel={node.badgeLabel}
      disabled={node.disabled}
      wrap={wrapLabels}
      {...(node.render !== undefined
        ? { render: node.render }
        : node.href !== undefined
          ? { render: <a href={node.href} /> }
          : { onClick: () => select(node.id) })}
    >
      {node.label}
    </KapiPanelItem>
  );

  // Elegir un resultado, sea botón o enlace, termina la búsqueda. Con Ctrl o Cmd el enlace se abre en otra
  // pestaña y la búsqueda sigue.
  const onResultClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target.closest(".kapi-ctxitem") : null;
    if (!target || target.getAttribute("aria-disabled") === "true") return;
    setQuery("");
    if (mobile && closeOnSelect) setOpen(false);
  };
  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (query === "" || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      // La primera vez vacía la búsqueda; recién con el campo vacío Escape cierra el cajón del celular.
      event.preventDefault();
      event.stopPropagation();
      setQuery("");
    } else if (event.key === "Enter") {
      event.preventDefault();
      listRef.current
        ?.querySelector<HTMLElement>('.kapi-ctxitem:not(:disabled, [aria-disabled="true"])')
        ?.click();
    }
  };
  const searchField = searchable ? (
    <KapiPanelSearch
      value={query}
      placeholder={tx.searchPlaceholder}
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={onSearchKeyDown}
    />
  ) : (
    tools
  );
  const slotProps = { ...rest, tools: searchField, title: title ?? nav.panel.label, open: isOpen };

  if (searching) {
    const results = searchNav(tree, query, nav.railId);
    return (
      <KapiContextSlot {...slotProps} onOpenChange={setOpen}>
        <KapiPanelList ref={listRef} onClick={onResultClick}>
          {results.map((group) => (
            <Fragment key={group.id}>
              {group.label !== "" && <KapiPanelLabel>{group.label}</KapiPanelLabel>}
              {group.items.map((node) => renderItem(node, node.id === nav.leafId))}
            </Fragment>
          ))}
        </KapiPanelList>
        {/* Siempre montado: un lector de pantalla sólo anuncia lo que cambia dentro de una región que ya estaba. */}
        <div role="status">{results.length === 0 && <KapiPanelHint>{tx.noResults}</KapiPanelHint>}</div>
      </KapiContextSlot>
    );
  }

  return (
    <KapiContextSlot {...slotProps} onOpenChange={setOpen}>
      {listLabel != null && <KapiPanelLabel>{listLabel}</KapiPanelLabel>}
      <PanelTrack ref={listRef} active={nav.leafId ?? null} onClick={closeOnActive}>
        {panelRuns(nav.panel.children ?? []).map((run) =>
          run.group ? (
            <KapiPanelGroup<Id>
              key={run.group.id}
              label={run.group.label}
              icon={run.group.icon}
              badge={run.group.badge}
              badgeTone={run.group.badgeTone}
              badgeLabel={run.group.badgeLabel}
              items={(run.group.children ?? []).map(toGroupItem)}
              activeId={run.group.id === firstLevel ? secondLevel : undefined}
              {...(run.group.id === firstLevel && secondLevel === undefined ? { defaultOpen: true } : {})}
              onSelect={select}
            />
          ) : (
            // Cada tramo de ítems sueltos es su propia lista; el indicador es el de `PanelTrack`.
            <KapiPanelList key={run.items[0]!.id}>
              {run.items.map((node) => renderItem(node, node.id === firstLevel))}
            </KapiPanelList>
          )
        )}
      </PanelTrack>
      {children}
    </KapiContextSlot>
  );
};
