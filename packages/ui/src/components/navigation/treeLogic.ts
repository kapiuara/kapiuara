// Lógica pura de KapiuaraTree (sin React): se testea acá, no en el markup.
import { normalizeText } from "../inputs/selectLogic";

/**
 * Nodo de `KapiuaraTree`. `T` tipa `data` (el dato de negocio que vuelve en los callbacks y en `renderLabel`);
 * `Id` acota los ids (p. ej. una unión de literales).
 */
export type KapiuaraTreeNode<T = unknown, Id extends string = string> = {
  id: Id;
  /** Texto del nodo: lo muestra, lo nombra y lo usa el type-ahead (el contenido rico va por `renderLabel`). */
  label: string;
  /** Hijos ya cargados. */
  children?: KapiuaraTreeNode<T, Id>[];
  /** Hijos que todavía no se cargaron: el nodo se puede expandir y `onExpand` los trae. */
  hasChildren?: boolean;
  /** Hijos cargándose (con `hasChildren`): muestra el spinner y marca `aria-busy`. */
  loading?: boolean;
  /** Enfocable pero no se selecciona ni se expande. */
  disabled?: boolean;
  /** Dato propio del nodo; el árbol no lo lee, sólo lo devuelve en los callbacks y en `renderLabel`. */
  data?: T;
};

/** Un nodo visible (sus ancestros están expandidos), con los datos ARIA de su posición. */
export type KapiuaraTreeVisibleNode = {
  node: KapiuaraTreeNode;
  level: number;
  setSize: number;
  posInSet: number;
  parentId: string | null;
};

export type KapiuaraTreeKeyAction =
  | { type: "focus"; id: string }
  | { type: "expand"; id: string }
  | { type: "collapse"; id: string }
  | { type: "select"; id: string }
  | { type: "expandMany"; ids: string[] };

/** ¿Se puede expandir? Con hijos cargados o con `hasChildren` (carga diferida). */
export const isExpandable = (node: KapiuaraTreeNode): boolean =>
  (node.children?.length ?? 0) > 0 || node.hasChildren === true;

/**
 * ¿Hay que pedir los hijos al expandirlo? Sólo un nodo diferido (`hasChildren`) sin `children` cargados y que
 * no esté cargando: es cuando `KapiuaraTree` llama a `onExpand`.
 */
export const needsChildren = (node: KapiuaraTreeNode): boolean =>
  node.hasChildren === true && node.children === undefined && node.loading !== true;

/** Aplana el árbol en el orden visual: sólo entran los hijos de nodos expandidos (con todos sus ancestros abiertos). */
export const flattenVisible = (
  nodes: ReadonlyArray<KapiuaraTreeNode>,
  expanded: ReadonlyArray<string>
): KapiuaraTreeVisibleNode[] => {
  const open = new Set(expanded);
  const out: KapiuaraTreeVisibleNode[] = [];
  const walk = (list: ReadonlyArray<KapiuaraTreeNode>, level: number, parentId: string | null) => {
    list.forEach((node, i) => {
      out.push({ node, level, setSize: list.length, posInSet: i + 1, parentId });
      if (open.has(node.id) && node.children?.length) walk(node.children, level + 1, node.id);
    });
  };
  walk(nodes, 1, null);
  return out;
};

/** Ids de los ancestros de `id`, de la raíz al padre; `null` si el nodo no existe. */
export const findAncestors = (nodes: ReadonlyArray<KapiuaraTreeNode>, id: string): string[] | null => {
  for (const node of nodes) {
    if (node.id === id) return [];
    if (node.children) {
      const below = findAncestors(node.children, id);
      if (below) return [node.id, ...below];
    }
  }
  return null;
};

/**
 * Nodo que lleva el `tabIndex=0` (roving): el enfocado si se ve; si quedó oculto, su ancestro visible más
 * cercano; sin foco previo, el primer seleccionado visible y si no, el primero.
 */
export const resolveTabStop = (
  nodes: ReadonlyArray<KapiuaraTreeNode>,
  visible: ReadonlyArray<KapiuaraTreeVisibleNode>,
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
  visible: ReadonlyArray<KapiuaraTreeVisibleNode>,
  fromIndex: number,
  query: string
): string | null => {
  const q = normalizeText(query);
  if (!q || visible.length === 0) return null;
  const repeated = q.length > 1 && [...q].every((c) => c === q[0]);
  const needle = repeated ? q.charAt(0) : q;
  const start = q.length > 1 && !repeated ? fromIndex : fromIndex + 1;
  for (let step = 0; step < visible.length; step++) {
    const v = visible[(start + step) % visible.length];
    if (v && normalizeText(v.node.label).startsWith(needle)) return v.node.id;
  }
  return null;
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
  nodes: ReadonlyArray<KapiuaraTreeNode>;
  visible: ReadonlyArray<KapiuaraTreeVisibleNode>;
  focusId: string;
  expanded: ReadonlyArray<string>;
}): KapiuaraTreeKeyAction | null => {
  const i = visible.findIndex((v) => v.node.id === focusId);
  const current = visible[i];
  if (!current) return null;
  const { node } = current;
  const isOpen = expanded.includes(node.id);
  const focus = (target: KapiuaraTreeVisibleNode | undefined): KapiuaraTreeKeyAction | null =>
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
