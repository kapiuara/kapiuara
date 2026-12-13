import { useMemo } from "react";
import { KapiRail, type KapiRailItem, type KapiRailProps } from "../layout/KapiRail";
import type { KapiNavNode } from "./navModel";
import { deriveNav } from "./navModelLogic";

/** Props de `KapiNavRail`: las de `KapiRail` salvo `items`/`activeId`, que salen del árbol. */
export type KapiNavRailProps<Id extends string = string> = Omit<KapiRailProps<Id>, "items" | "activeId"> & {
  /** Árbol de navegación: los nodos de profundidad 0 son los ítems del rail. */
  tree: ReadonlyArray<KapiNavNode<Id>>;
  /** Id actual (normalmente de la URL), a cualquier profundidad: se marca su ítem del rail. */
  currentId?: NoInfer<Id> | null | undefined;
  /**
   * Igual que en `KapiNavPanel`. El rail marca el mismo ítem en los dos casos; existe para pasar
   * las mismas opciones a los dos con `useKapiNav`. @default true
   */
  resolveToLeaf?: boolean | undefined;
};

/** Nodo del árbol → ítem de `KapiRail` (sus hijos son del panel, no del rail). */
const toRailItem = <Id extends string>(node: KapiNavNode<Id>): KapiRailItem<Id> => ({
  id: node.id,
  label: node.label,
  ...(node.shortLabel !== undefined ? { shortLabel: node.shortLabel } : {}),
  icon: node.icon ?? null,
  ...(node.href !== undefined ? { href: node.href } : {}),
  ...(node.render !== undefined ? { render: node.render } : {}),
  ...(node.pinned !== undefined ? { pinned: node.pinned } : {}),
  ...(node.badge !== undefined ? { badge: node.badge } : {}),
  ...(node.badgeTone !== undefined ? { badgeTone: node.badgeTone } : {}),
  ...(node.badgeLabel !== undefined ? { badgeLabel: node.badgeLabel } : {})
});

/**
 * `KapiRail` dibujado desde el árbol de navegación: el ítem activo se deriva de `currentId` aunque sea
 * un subítem del panel. `onSelect(id)` recibe el id del ítem del rail; con `useKapiNav` va a su última
 * hoja visitada (o la primera) y en el celular abre el panel.
 */
export const KapiNavRail = <Id extends string = string>({
  tree,
  currentId,
  resolveToLeaf = true,
  ...rest
}: KapiNavRailProps<Id>) => {
  const items = useMemo(() => tree.map(toRailItem), [tree]);
  const railId = deriveNav(tree, currentId, { resolveToLeaf }).railId;
  return <KapiRail {...rest} items={items} {...(railId !== null ? { activeId: railId } : {})} />;
};
