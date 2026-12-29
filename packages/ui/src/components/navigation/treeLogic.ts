// Lógica pura de KapiTree (sin React): se testea acá, no en el markup.
import { foldSearchText } from "../groupSearchLogic";
import { findTypeaheadMatch } from "../overlays/menuKeyboardLogic";

/**
 * Nodo de `KapiTree`. `T` tipa `data` (el dato de negocio que vuelve en los callbacks y en `renderLabel`);
 * `Id` acota los ids (p. ej. una unión de literales).
 */
export type KapiTreeNode<T = unknown, Id extends string = string> = {
  id: Id;
  /** Texto del nodo: lo muestra, lo nombra y lo usa el type-ahead (el contenido rico va por `renderLabel`). */
  label: string;
  /** Hijos ya cargados. */
  children?: KapiTreeNode<T, Id>[] | undefined;
  /** Hijos que todavía no se cargaron: el nodo se puede expandir y `onExpand` los trae. */
  hasChildren?: boolean | undefined;
  /** Hijos cargándose (con `hasChildren`): muestra el spinner y marca `aria-busy`. */
  loading?: boolean | undefined;
  /** Enfocable pero no se selecciona ni se expande. */
  disabled?: boolean | undefined;
  /** Cuántos elementos tiene, al final de la fila. Se lee después del nombre («Alumnos 12»). */
  count?: number | undefined;
  /** Una línea antes de este nodo, para separar grupos. No se dibuja si es el primero de su nivel. */
  separatorBefore?: boolean | undefined;
  /** Dato propio del nodo; el árbol no lo lee, sólo lo devuelve en los callbacks y en `renderLabel`. */
  data?: T | undefined;
};

/** Un nodo visible (sus ancestros están expandidos), con los datos ARIA de su posición. */
export type KapiTreeVisibleNode = {
  node: KapiTreeNode;
  level: number;
  setSize: number;
  posInSet: number;
  parentId: string | null;
};

export type KapiTreeKeyAction =
  | { type: "focus"; id: string }
  | { type: "expand"; id: string }
  | { type: "collapse"; id: string }
  | { type: "select"; id: string }
  | { type: "expandMany"; ids: string[] };

/** ¿Se puede expandir? Con hijos cargados o con `hasChildren` (carga diferida). */
export const isExpandable = (node: KapiTreeNode): boolean =>
  (node.children?.length ?? 0) > 0 || node.hasChildren === true;

/**
 * ¿Hay que pedir los hijos al expandirlo? Sólo un nodo diferido (`hasChildren`) sin `children` cargados y que
 * no esté cargando: es cuando `KapiTree` llama a `onExpand`.
 */
export const needsChildren = (node: KapiTreeNode): boolean =>
  node.hasChildren === true && node.children === undefined && node.loading !== true;

/**
 * En qué anda la carga de los hijos de un nodo, cuando la maneja `loadChildren`.
 *
 * No hay estado "nunca se pidió": eso es la ausencia de entrada en el mapa, y es lo que hace que
 * volver a expandir un nodo que falló lo pida de nuevo.
 */
export type KapiTreeLoad =
  { status: "loading" } | { status: "error" } | { status: "done"; children: readonly KapiTreeNode[] };

/**
 * Proyecta el estado de las cargas sobre el árbol: `done` escribe los `children` y `loading` escribe
 * `loading: true`.
 *
 * Existe para que el render NO tenga que saber de dónde salieron los hijos. Un nodo cargado por
 * `loadChildren` y uno que vino con sus `children` en `nodes` llegan al `<li>` con la misma forma, así
 * que `isExpandable`, `needsChildren`, `flattenVisible`, el spinner y el `aria-busy` siguen valiendo sin
 * una sola rama nueva. El `error` es lo único que no entra acá, porque `KapiTreeNode` no tiene dónde
 * ponerlo: ese lo lee el componente del mismo mapa.
 *
 * Devuelve el MISMO arreglo si no hay nada que proyectar. Es lo que mantiene estable la identidad de
 * `nodes` para el `useMemo` de los nodos visibles cuando no hay cargas en vuelo, que es el caso de
 * todo árbol que no usa `loadChildren`.
 */
/**
 * Deshace lo que `withLoadedChildren` AGREGÓ en materia de carga, y sólo eso: devuelve el `loading`
 * de cada nodo al que tenía el consumidor.
 *
 * Existe porque reordenar necesita las dos cosas a la vez. El movimiento tiene que buscarse contra
 * el árbol PROYECTADO —un hijo que vino de `loadChildren` existe sólo ahí, y buscarlo contra los
 * `nodes` del consumidor lo haría invisible: `moveSibling` devolvería `null` y la tecla no haría
 * nada—, pero lo que se le entrega al consumidor no puede llevar el `loading` del componente: él lo
 * guarda en sus `nodes` y entonces la proyección lo respeta para siempre, con el spinner y el
 * `aria-busy` encendidos al lado de hijos que ya cargaron.
 *
 * Los hijos cargados SÍ viajan. No son estado transitorio: son los datos que el consumidor acaba de
 * reordenar, y sin ellos el reordenamiento no significaría nada.
 */
export const withoutProjectedLoading = <T, Id extends string>(
  nodes: readonly KapiTreeNode<T, Id>[],
  loads: ReadonlyMap<string, KapiTreeLoad>,
  original: ReadonlyMap<string, KapiTreeNode<T, Id>>
): KapiTreeNode<T, Id>[] =>
  nodes.map((node) => {
    const children =
      node.children === undefined ? undefined : withoutProjectedLoading(node.children, loads, original);
    // Sólo se toca el `loading` que puso la proyección; el que trajo el consumidor se respeta.
    const propio = loads.get(node.id)?.status === "loading" ? original.get(node.id)?.loading : node.loading;
    const { loading: _descartado, ...resto } = node;
    return {
      ...resto,
      ...(children === undefined ? {} : { children }),
      ...(propio === undefined ? {} : { loading: propio })
    } as KapiTreeNode<T, Id>;
  });

/** Indexa un árbol por id, para poder comparar un nodo proyectado con el que mandó el consumidor. */
export const indexById = <T, Id extends string>(
  nodes: readonly KapiTreeNode<T, Id>[],
  into: Map<string, KapiTreeNode<T, Id>> = new Map()
): Map<string, KapiTreeNode<T, Id>> => {
  for (const node of nodes) {
    into.set(node.id, node);
    if (node.children) indexById(node.children, into);
  }
  return into;
};

export const withLoadedChildren = <T, Id extends string>(
  nodes: readonly KapiTreeNode<T, Id>[],
  loads: ReadonlyMap<string, KapiTreeLoad>
): readonly KapiTreeNode<T, Id>[] => {
  if (loads.size === 0) return nodes;
  let cambio = false;
  const proyectados = nodes.map((node) => {
    const hijos = withLoadedChildren(node.children ?? [], loads);
    const load = loads.get(node.id);
    // Los hijos cargados ganan sobre los que ya venían: si el consumidor manda `children` para este
    // nodo, `needsChildren` nunca lo pide y no hay `load` que pueda pisarlos.
    const children =
      load?.status === "done"
        ? (load.children as readonly KapiTreeNode<T, Id>[])
        : node.children === undefined
          ? undefined
          : hijos;
    const loading = load?.status === "loading" ? true : node.loading;
    if (children === node.children && loading === node.loading) return node;
    cambio = true;
    return {
      ...node,
      ...(children === undefined ? {} : { children: children as KapiTreeNode<T, Id>[] }),
      ...(loading === undefined ? {} : { loading })
    };
  });
  return cambio ? proyectados : nodes;
};

/** Lo que un reordenamiento movió, con lo necesario para persistirlo y para anunciarlo. */
export type KapiTreeReorderDetail<T = unknown, Id extends string = string> = {
  /** El nodo que se movió. */
  node: KapiTreeNode<T, Id>;
  /** Posición que tenía entre sus hermanos, desde 0. */
  from: number;
  /** Posición nueva entre sus hermanos, desde 0. */
  to: number;
  /** El padre dentro del que se movió, o `null` si es una raíz. */
  parentId: Id | null;
  /** Cuántos hermanos hay en ese nivel, contándolo a él. Es el «de N» del anuncio. */
  total: number;
};

/**
 * Mueve un nodo `delta` lugares entre sus HERMANOS, y devuelve el árbol nuevo con el detalle.
 *
 * `null` cuando no se puede mover: el id no existe, o el destino cae fuera del nivel. Que el borde
 * devuelva `null` en lugar de pasar al nivel de arriba es la decisión importante: un «mover abajo»
 * que al llegar al último hermano saca al nodo de su padre reordena algo que el usuario no pidió, y
 * en un árbol de permisos o de carpetas eso no es un reordenamiento, es una mudanza.
 *
 * No muta: copia sólo la rama por la que baja, así el resto del árbol conserva su identidad.
 */
export const moveSibling = <T, Id extends string>(
  nodes: readonly KapiTreeNode<T, Id>[],
  id: Id,
  delta: number
): { nodes: KapiTreeNode<T, Id>[]; detail: KapiTreeReorderDetail<T, Id> } | null => {
  type Resultado = { nodes: KapiTreeNode<T, Id>[]; detail: KapiTreeReorderDetail<T, Id> };
  const enNivel = (lista: readonly KapiTreeNode<T, Id>[], parentId: Id | null): Resultado | null => {
    const from = lista.findIndex((n) => n.id === id);
    if (from !== -1) {
      const to = from + delta;
      if (to < 0 || to >= lista.length) return null;
      const node = lista[from]!;
      const movido = [...lista];
      movido.splice(from, 1);
      movido.splice(to, 0, node);
      return { nodes: movido, detail: { node, from, to, parentId, total: lista.length } };
    }
    for (let i = 0; i < lista.length; i += 1) {
      const padre = lista[i]!;
      if (padre.children === undefined) continue;
      const bajo = enNivel(padre.children, padre.id);
      if (bajo === null) continue;
      const copia = [...lista];
      copia[i] = { ...padre, children: bajo.nodes };
      return { nodes: copia, detail: bajo.detail };
    }
    return null;
  };
  return enNivel(nodes, null);
};

/**
 * El árbol con sólo lo que coincide con `query` (en `label`, sin distinguir acentos ni mayúsculas) y sus
 * ancestros, y los ids que hay que abrir para verlo. Un nodo que coincide conserva todos sus hijos: ocultar
 * los que no coinciden haría creer que no están. Sin consulta devuelve los mismos nodos.
 */
export const searchTree = <T, Id extends string>(
  nodes: readonly KapiTreeNode<T, Id>[],
  query: string
): { nodes: readonly KapiTreeNode<T, Id>[]; openIds: Id[] } => {
  const needle = foldSearchText(query);
  const openIds: Id[] = [];
  if (needle === "") return { nodes, openIds };
  const walk = (list: readonly KapiTreeNode<T, Id>[]): KapiTreeNode<T, Id>[] =>
    list.flatMap((node) => {
      const at = openIds.length;
      const below = walk(node.children ?? []);
      // El padre va antes que lo que se abrió adentro.
      if (below.length > 0) openIds.splice(at, 0, node.id);
      if (foldSearchText(node.label).includes(needle)) return [node];
      return below.length > 0 ? [{ ...node, children: below }] : [];
    });
  return { nodes: walk(nodes), openIds };
};

/** Aplana el árbol en el orden visual: sólo entran los hijos de nodos expandidos (con todos sus ancestros abiertos). */
export const flattenVisible = (
  nodes: ReadonlyArray<KapiTreeNode>,
  expanded: ReadonlyArray<string>
): KapiTreeVisibleNode[] => {
  const open = new Set(expanded);
  const out: KapiTreeVisibleNode[] = [];
  const walk = (list: ReadonlyArray<KapiTreeNode>, level: number, parentId: string | null) => {
    list.forEach((node, i) => {
      out.push({ node, level, setSize: list.length, posInSet: i + 1, parentId });
      if (open.has(node.id) && node.children?.length) walk(node.children, level + 1, node.id);
    });
  };
  walk(nodes, 1, null);
  return out;
};

/** Cualquier árbol con `id` y `children`: el de `KapiTree` y el modelo de navegación. */
export type TreeLike<N> = { id: string; children?: ReadonlyArray<N> | undefined };

/** Nodos de la raíz hasta el de `id`, inclusive; `null` si no existe. Primero en profundidad. */
export const findNodePath = <N extends TreeLike<N>>(nodes: ReadonlyArray<N>, id: string): N[] | null => {
  for (const node of nodes) {
    if (node.id === id) return [node];
    if (node.children) {
      const below = findNodePath(node.children, id);
      if (below) return [node, ...below];
    }
  }
  return null;
};

/** Ids de los ancestros de `id`, de la raíz al padre; `null` si el nodo no existe. */
export const findAncestors = <N extends TreeLike<N>>(nodes: ReadonlyArray<N>, id: string): string[] | null =>
  findNodePath(nodes, id)
    ?.slice(0, -1)
    .map((node) => node.id) ?? null;

/** Qué nodos se abren entrando en ellos; `level` cuenta desde la raíz del árbol entero (1). */
export type KapiTreeOpensAsBranch<T = unknown, Id extends string = string> = (
  node: KapiTreeNode<T, Id>,
  level: number
) => boolean;

/** ¿Se entra en este nodo? Una hoja no: no tiene nada que mostrar adentro. */
const isBranchNode = <T, Id extends string>(
  node: KapiTreeNode<T, Id>,
  level: number,
  opens: KapiTreeOpensAsBranch<T, Id> | undefined
): boolean => opens !== undefined && isExpandable(node) && opens(node, level);

/**
 * La rama abierta: su nodo, la rama a la que se vuelve (`null`: el árbol entero) y los nodos de por medio, que
 * hay que desplegar para verla al volver. `null` si no hay rama o el nodo no existe.
 */
export const branchView = <T, Id extends string>(
  nodes: ReadonlyArray<KapiTreeNode<T, Id>>,
  branchId: Id | null,
  opens: KapiTreeOpensAsBranch<T, Id> | undefined
): { node: KapiTreeNode<T, Id>; parent: KapiTreeNode<T, Id> | null; between: Id[] } | null => {
  const path = branchId === null ? null : findNodePath<KapiTreeNode<T, Id>>(nodes, branchId);
  const node = path?.at(-1);
  if (!path || !node) return null;
  const above = path.slice(0, -1);
  const at = above.findLastIndex((n, i) => isBranchNode(n, i + 1, opens));
  return { node, parent: above[at] ?? null, between: above.slice(at + 1).map((n) => n.id) };
};

/** Ids de los nodos en los que se entra, a cualquier profundidad. */
export const branchIdsOf = <T, Id extends string>(
  nodes: ReadonlyArray<KapiTreeNode<T, Id>>,
  opens: KapiTreeOpensAsBranch<T, Id> | undefined
): ReadonlySet<string> => {
  const ids = new Set<string>();
  const walk = (list: ReadonlyArray<KapiTreeNode<T, Id>>, level: number) =>
    list.forEach((node) => {
      if (isBranchNode(node, level, opens)) ids.add(node.id);
      if (node.children) walk(node.children, level + 1);
    });
  if (opens) walk(nodes, 1);
  return ids;
};

/**
 * La rama en la que se ve un nodo de `KapiTree opensAsBranch` (él mismo, si es una): el `branchId` de la página
 * actual. `null` si está en el primer nivel o no existe.
 */
export const treeBranchOf = <T, Id extends string>(
  nodes: ReadonlyArray<KapiTreeNode<T, Id>>,
  id: NoInfer<Id>,
  opensAsBranch: KapiTreeOpensAsBranch<T, Id>
): Id | null =>
  findNodePath<KapiTreeNode<T, Id>>(nodes, id)?.findLast((n, i) => isBranchNode(n, i + 1, opensAsBranch))
    ?.id ?? null;

/**
 * Nodo que lleva el `tabIndex=0` (roving): el enfocado si se ve; si quedó oculto, su ancestro visible más
 * cercano; sin foco previo, el primer seleccionado visible y si no, el primero.
 */
export const resolveTabStop = (
  nodes: ReadonlyArray<KapiTreeNode>,
  visible: ReadonlyArray<KapiTreeVisibleNode>,
  focusId: string | null,
  selected: ReadonlyArray<string>
): string | null => {
  const shown = new Set(visible.map((v) => v.node.id));
  if (focusId !== null) {
    if (shown.has(focusId)) return focusId;
    const ancestor = (findAncestors(nodes, focusId) ?? []).reverse().find((a) => shown.has(a));
    if (ancestor) return ancestor;
  }
  const firstSelected = visible.find((v) => selected.includes(v.node.id));
  return firstSelected?.node.id ?? visible[0]?.node.id ?? null;
};

/** Alterna un nodo expandido sin mutar. */
export const toggleExpandedId = (expanded: ReadonlyArray<string>, id: string): string[] =>
  expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id];

/** Selección: en simple reemplaza (re-seleccionar no deselecciona); en múltiple alterna. */
export const toggleSelectedId = <Id extends string>(
  selected: ReadonlyArray<Id>,
  id: Id,
  multiple: boolean
): Id[] => {
  if (!multiple) return [id];
  return selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
};

/**
 * Type-ahead: el siguiente nodo visible (después del actual, con vuelta) cuyo texto empieza con `query`, sin
 * mayúsculas ni acentos. Una consulta de varias letras puede quedarse en el actual; repetir la misma letra
 * ("aa") recorre los que empiezan con ella. Contrato: `fromIndex` es el índice del nodo enfocado en `visible`
 * (`0 <= fromIndex < visible.length`); quien llama descarta el caso sin nodo enfocado.
 */
export const matchTypeahead = (
  visible: ReadonlyArray<KapiTreeVisibleNode>,
  fromIndex: number,
  query: string
): string | null => {
  const index = findTypeaheadMatch(visible.length, (i) => visible[i]!.node.label, fromIndex, query, {
    cycleRepeated: true
  });
  return index < 0 ? null : visible[index]!.node.id;
};

/** Teclas que maneja `treeKeyAction` (fuente única: el componente las previene aunque no hagan nada). */
export const TREE_KEYS: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "Enter",
  " ",
  "*"
]);

/** Qué hace una tecla sobre el nodo enfocado (WAI-ARIA APG, Tree View); `null` si no le corresponde. */
export const treeKeyAction = ({
  key,
  nodes,
  visible,
  focusId,
  expanded
}: {
  key: string;
  nodes: ReadonlyArray<KapiTreeNode>;
  visible: ReadonlyArray<KapiTreeVisibleNode>;
  focusId: string;
  expanded: ReadonlyArray<string>;
}): KapiTreeKeyAction | null => {
  const i = visible.findIndex((v) => v.node.id === focusId);
  const current = visible[i];
  if (!current) return null;
  const { node } = current;
  const isOpen = expanded.includes(node.id);
  const focus = (target: KapiTreeVisibleNode | undefined): KapiTreeKeyAction | null =>
    target ? { type: "focus", id: target.node.id } : null;

  switch (key) {
    case "ArrowDown":
      return focus(visible[i + 1]);
    case "ArrowUp":
      return focus(visible[i - 1]);
    case "Home":
      return focus(visible[0]);
    case "End":
      return focus(visible[visible.length - 1]);
    case "ArrowRight":
      if (node.disabled || !isExpandable(node)) return null;
      if (!isOpen) return { type: "expand", id: node.id };
      return visible[i + 1]?.parentId === node.id ? focus(visible[i + 1]) : null;
    case "ArrowLeft":
      if (isOpen && isExpandable(node) && !node.disabled) return { type: "collapse", id: node.id };
      return current.parentId === null ? null : { type: "focus", id: current.parentId };
    case "Enter":
    case " ":
      return node.disabled ? null : { type: "select", id: node.id };
    case "*": {
      const siblings =
        current.parentId === null
          ? nodes
          : (visible.find((v) => v.node.id === current.parentId)?.node.children ?? []);
      const ids = siblings
        .filter((s) => !s.disabled && isExpandable(s) && !expanded.includes(s.id))
        .map((s) => s.id);
      return ids.length ? { type: "expandMany", ids } : null;
    }
    default:
      return null;
  }
};
