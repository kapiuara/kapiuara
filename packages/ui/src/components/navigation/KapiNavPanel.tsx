import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { KapiContextSlot, type KapiContextSlotProps } from "../layout/KapiContextSlot";
import { KapiPanelItem, KapiPanelLabel, KapiPanelList } from "../layout/KapiPanelParts";
import { useControllableState } from "../../hooks/useControllableState";
import { useHydrated } from "../../hooks/useHydrated";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { PANEL_LIST_SLOTS } from "../layout/panelListSlots";
import { slot } from "../slotsLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { KapiPanelGroup, type KapiPanelGroupItem } from "./KapiPanelGroup";
import { useKapiPanelMini } from "./panelMini";
import type { KapiNavNode } from "./navModel";
import { deriveNav, panelRuns } from "./navModelLogic";
import { defaultPanelOpen } from "./navPanelOpen";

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
  /** Contenido extra debajo de la lista (filtros, ayudas). */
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
  children
}: {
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

  return (
    <KapiContextSlot {...rest} title={title ?? nav.panel.label} open={isOpen} onOpenChange={setOpen}>
      {listLabel != null && <KapiPanelLabel>{listLabel}</KapiPanelLabel>}
      <PanelTrack active={nav.leafId ?? null} onClick={closeOnActive}>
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
              {run.items.map((node) => (
                <KapiPanelItem
                  key={node.id}
                  active={node.id === firstLevel}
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
              ))}
            </KapiPanelList>
          )
        )}
      </PanelTrack>
      {children}
    </KapiContextSlot>
  );
};
