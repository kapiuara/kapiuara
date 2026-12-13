import { findNodePath } from "./treeLogic";

/**
 * Lo que la lógica lee de un nodo: id, etiqueta, ruta e hijos. Sin React, para que entre en
 * `@kapiuara/ui/logic`. `KapiNavNode` lo cumple; también cualquier árbol propio con esta forma (por
 * ejemplo, el de `filterNav` de `@kapiuara/access` mapeado `key` → `id`).
 */
export type KapiNavTreeLike<N> = {
  id: string;
  label: string;
  href?: string | undefined;
  children?: ReadonlyArray<N> | undefined;
};

/** Un nivel de las migas: compatible con `KapiBreadcrumbItem` (sobra `id`, para el `onClick`). */
export type KapiNavCrumb<Id extends string = string> = { id: Id; label: string; href?: string | undefined };

/** Todo lo que se deriva del id actual; nada de esto se guarda. `N` es el tipo de nodo (`KapiNavNode<Id>`). */
export type KapiNavState<N extends KapiNavTreeLike<N>, Id extends string = N["id"]> = {
  /** Ids de la raíz hasta la hoja actual, inclusive. */
  path: Id[];
  /** Ítem activo del rail. */
  railId: Id | null;
  /** Nodo del rail cuyos hijos dibuja el panel; `null` si el ítem del rail no tiene hijos. */
  panel: N | null;
  /** Grupos del panel que contienen la hoja actual: los que se abren. */
  openIds: Id[];
  /** Hoja actual (un id con hijos se resuelve a su primera hoja). */
  leafId: Id | null;
  /** Migas de la raíz a la hoja. */
  breadcrumb: KapiNavCrumb<Id>[];
};

/** Nodos de la raíz hasta el de `id`, inclusive; `null` si no está. Es el mismo recorrido que usa `KapiTree`. */
export const findNavPath = <N extends KapiNavTreeLike<N>>(tree: ReadonlyArray<N>, id: string): N[] | null =>
  findNodePath(tree, id);

/** Primera hoja bajo `node` (por el primer hijo); un nodo sin hijos es su propia primera hoja. */
export const firstLeaf = <N extends KapiNavTreeLike<N>>(node: N): N => {
  const first = node.children?.[0];
  return first ? firstLeaf(first) : node;
};

/** Opciones de `deriveNav`. */
export type KapiDeriveNavOptions = {
  /**
   * Un id con hijos (un área del rail o un grupo del panel) se resuelve a su primera hoja. Con
   * `false` queda en ese nodo: se marca sólo el área (y se abre el grupo), sin ningún ítem del panel
   * activo, y las migas terminan ahí. Es lo que hace falta cuando la app manda una ruta huérfana
   * (`/administrador/*`) al id de su área. @default true
   */
  resolveToLeaf?: boolean | undefined;
};

/**
 * Deriva rail activo, panel, grupos abiertos, hoja y migas desde el id actual (el de la URL). Un id con
 * hijos se resuelve a su primera hoja (salvo `resolveToLeaf: false`); un id desconocido da un estado
 * vacío.
 */
export const deriveNav = <N extends KapiNavTreeLike<N>>(
  tree: ReadonlyArray<N>,
  currentId: string | null | undefined,
  { resolveToLeaf = true }: KapiDeriveNavOptions = {}
): KapiNavState<N> => {
  const found = currentId == null ? null : findNavPath(tree, currentId);
  if (!found) return { path: [], railId: null, panel: null, openIds: [], leafId: null, breadcrumb: [] };
  // Un id con hijos baja por el primer hijo hasta su primera hoja (lo mismo que `firstLeaf`).
  const nodes: N[] = [...found];
  if (resolveToLeaf)
    for (let next = found[found.length - 1]!.children?.[0]; next; next = next.children?.[0]) nodes.push(next);
  const rail = nodes[0]!;
  const last = nodes[nodes.length - 1]!;
  // Sin resolver, un nodo con hijos no es una hoja: no hay ítem activo y su grupo (si lo es) se abre.
  const isArea = !resolveToLeaf && (last.children?.length ?? 0) > 0;
  return {
    path: nodes.map((n) => n.id as N["id"]),
    railId: rail.id as N["id"],
    panel: rail.children?.length ? rail : null,
    // Entre el rail y la hoja: los nodos intermedios son los grupos del panel que la contienen.
    openIds: (isArea ? nodes.slice(1) : nodes.slice(1, -1)).map((n) => n.id as N["id"]),
    leafId: isArea ? null : (last.id as N["id"]),
    breadcrumb: nodes.map((n) => {
      const id = n.id as N["id"];
      return n.href === undefined ? { id, label: n.label } : { id, label: n.label, href: n.href };
    })
  };
};

/** `pathname` está dentro de `base`: igual, o empieza con `base` seguido de `/` (segmentos enteros). */
const within = (pathname: string, base: string): boolean =>
  pathname === base || pathname.startsWith(base.endsWith("/") ? base : `${base}/`);

/**
 * Id del nodo cuya ruta es el prefijo MÁS LARGO de `pathname` (por segmentos enteros), o `null`. Por
 * defecto la ruta de un nodo es su `href`; `getPath` la lee de otro lado (un mapa, un `meta`).
 */
export const matchNavId = <N extends KapiNavTreeLike<N>>(
  tree: ReadonlyArray<N>,
  pathname: string,
  getPath: (node: N) => string | undefined = (node) => node.href
): N["id"] | null => {
  let best: { id: N["id"]; length: number } | null = null;
  const walk = (nodes: ReadonlyArray<N>) => {
    for (const node of nodes) {
      const base = getPath(node);
      if (base !== undefined && within(pathname, base) && (best === null || base.length > best.length))
        best = { id: node.id, length: base.length };
      if (node.children) walk(node.children);
    }
  };
  walk(tree);
  return (best as { id: N["id"] } | null)?.id ?? null;
};

/**
 * Hoja a la que lleva un ítem del rail: la última visitada bajo él (`memory`, ítem del rail → hoja) si
 * sigue en el árbol bajo ese ítem; si no, su primera hoja. `null` si el ítem no existe.
 */
export const leafForRail = <N extends KapiNavTreeLike<N>>(
  tree: ReadonlyArray<N>,
  railId: string,
  memory: ReadonlyMap<string, N["id"]>
): N["id"] | null => {
  const rail = tree.find((node) => node.id === railId);
  if (!rail) return null;
  const remembered = memory.get(railId);
  if (remembered !== undefined && findNavPath(tree, remembered)?.[0] === rail) return remembered;
  return firstLeaf(rail).id;
};

/** Tramo del panel: un grupo (nodo con hijos) o una corrida de ítems sueltos seguidos. */
export type NavPanelRun<N> = { group: N; items?: undefined } | { group?: undefined; items: N[] };

/** Parte los hijos del panel en grupos y corridas de ítems sueltos, en orden. */
export const panelRuns = <N extends KapiNavTreeLike<N>>(nodes: ReadonlyArray<N>): NavPanelRun<N>[] => {
  const runs: NavPanelRun<N>[] = [];
  for (const node of nodes) {
    const last = runs[runs.length - 1];
    if (node.children?.length) runs.push({ group: node });
    else if (last?.items) last.items.push(node);
    else runs.push({ items: [node] });
  }
  return runs;
};
