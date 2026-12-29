import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { ChevronRight, MoreHorizontal, Search } from "lucide-react";
import {
  branchIdsOf,
  branchView,
  findNodePath,
  flattenVisible,
  isExpandable,
  matchTypeahead,
  needsChildren,
  TREE_KEYS,
  resolveTabStop,
  searchTree,
  toggleSelectedId,
  treeBranchOf,
  moveSibling,
  treeKeyAction,
  withLoadedChildren,
  withoutProjectedLoading,
  indexById,
  type KapiTreeLoad,
  type KapiTreeNode,
  type KapiTreeOpensAsBranch,
  type KapiTreeReorderDetail
} from "./treeLogic";
import "./contentShrink.css";
import "./KapiTree.css";
import { slot } from "../slotsLogic";
import { TREE_SLOTS } from "./treeSlots";
import { TreeBranchHeader } from "./TreeBranchHeader";
import type { KapiClassNames } from "../slotCatalog";
import { useTypeahead } from "../../hooks/useTypeahead";
import { isTypeaheadKey, TYPEAHEAD_MS } from "../overlays/menuKeyboardLogic";
import { useControllableState } from "../../hooks/useControllableState";
import { useVirtualList } from "../../hooks/useVirtualList";
import { useNarrowerThan } from "../../hooks/useNarrowerThan";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { revealInScroller } from "../../hooks/revealInScroller";
import { scrollerOf } from "../layout/useStickyEdge";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiAsyncResourceContext } from "../../hooks/useAsyncResource";
import { KapiButton } from "../inputs/KapiButton";
import { KapiInput } from "../inputs/KapiInput";
import { foldSearchText } from "../groupSearchLogic";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { logicalKeyOf } from "../../hooks/directionLogic";

/** Partes de `KapiTree` que acepta `classNames`. */
export type KapiTreeClassNames = KapiClassNames<"tree">;

export type KapiTreeLabels = {
  /** Descripción de un nodo mientras carga sus hijos. */
  loading: string;
  /** Descripción de un nodo cuyos hijos no se pudieron cargar. */
  error: string;
  /** Texto del botón que vuelve a pedir los hijos de un nodo que falló. */
  retry: string;
  /** Anuncio de un nodo que se movió. `{label}` es su nombre, `{n}` la posición y `{total}` el nivel. */
  moved: string;
  /** Nombre accesible del campo que renombra un nodo. */
  rename: string;
  /** Nombre accesible del botón de acciones de un nodo. `{label}` es el nombre del nodo. */
  actions: string;
  /** Nombre accesible del buscador (`searchable`). */
  search: string;
  searchPlaceholder: string;
  /** Lo que se ve y se anuncia cuando nada coincide. */
  noResults: string;
  /** Botón que vuelve a la rama anterior (`opensAsBranch`). `{label}` es su nombre. */
  back: string;
  /** Botón que vuelve al árbol entero. */
  backToStart: string;
  /** Descripción de un nodo en el que se entra. */
  opensBranch: string;
};

export const DEFAULT_TREE_LABELS: KapiTreeLabels = {
  loading: "Cargando…",
  error: "No se pudieron cargar los elementos de este nodo.",
  retry: "Reintentar",
  moved: "{label}: posición {n} de {total}",
  rename: "Nuevo nombre",
  actions: "Acciones de {label}",
  search: "Buscar",
  searchPlaceholder: "Buscar…",
  noResults: "Ningún elemento coincide.",
  back: "Volver a {label}",
  backToStart: "Volver al inicio",
  opensBranch: "Abre su contenido"
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ul role="tree">`. `T` (el `data` de los
 * nodos) e `Id` se infieren de `nodes`, sin escribir los argumentos de tipo.
 */
export type KapiTreeProps<T = unknown, Id extends string = string> = Omit<
  HTMLAttributes<HTMLUListElement>,
  "children" | "onSelect" | "defaultValue" | "onChange"
> & {
  /** Nodos raíz del árbol, con sus hijos anidados (o cargados al expandir con `onExpand`). */
  nodes: readonly KapiTreeNode<T, Id>[];
  /** Controlado: ids expandidos (mismo nombre que en `KapiTable`). */
  expandedIds?: readonly NoInfer<Id>[] | undefined;
  /** Expandidos al inicio cuando no es controlado. */
  defaultExpandedIds?: readonly NoInfer<Id>[] | undefined;
  /** Nueva lista de expandidos (controlado o no). */
  onExpandedIdsChange?: ((expandedIds: Id[]) => void) | undefined;
  /**
   * Pide los hijos de un nodo diferido: se dispara al expandir un nodo con `hasChildren`, sin `children` y que
   * no esté `loading`. No se repite para un nodo ya cargado (para seguir cada expansión, `onExpandedIdsChange`).
   * Si la carga falla, el consumidor tiene que volver a poner `loading: false` (sin `children`) para que el
   * nodo pueda reintentar al expandirse de nuevo.
   */
  onExpand?: ((node: KapiTreeNode<T, Id>) => void) | undefined;
  /**
   * Trae los hijos de un nodo diferido y deja que el árbol maneje el ciclo entero: muestra el spinner y
   * `aria-busy` mientras carga, guarda los hijos cuando llegan, y si falla muestra el error del nodo con
   * un botón para reintentar. La carga se **aborta** por el `signal` al colapsar el nodo y al desmontar.
   *
   * Es la forma preferida sobre `onExpand`, que delega el ciclo al consumidor y no tiene estado de error.
   * Si están las dos, gana ésta y `onExpand` no se llama.
   */
  loadChildren?:
    | ((node: KapiTreeNode<T, Id>, context: KapiAsyncResourceContext) => Promise<KapiTreeNode<T, Id>[]>)
    | undefined;
  /**
   * Habilita reordenar con el teclado: `Alt+Flechas` mueve el nodo enfocado entre sus hermanos y
   * llama a esto con el árbol nuevo y el detalle del movimiento. El árbol no es dueño de `nodes`, así
   * que el consumidor aplica lo que recibe. Sin esta prop, `Alt+Flechas` no hace nada.
   */
  onReorder?: ((nodes: KapiTreeNode<T, Id>[], detail: KapiTreeReorderDetail<T, Id>) => void) | undefined;
  /**
   * Habilita renombrar en el lugar: `F2` sobre el nodo enfocado abre un campo con su nombre, Enter
   * (o salir del campo) confirma y Escape cancela. No se llama con un nombre vacío ni con el mismo
   * de antes. Sin esta prop, `F2` no hace nada.
   */
  onRename?: ((node: KapiTreeNode<T, Id>, next: string) => void) | undefined;
  /**
   * Acciones de cada nodo, en un menú que abre un botón en su fila. Devolver un arreglo vacío (o no
   * pasar la prop) no dibuja el botón; un nodo `disabled` tampoco lo tiene. El botón sigue al nodo
   * enfocado con el mismo tabindex itinerante que los nodos, así el árbol sigue siendo UNA parada
   * de tabulación.
   */
  nodeActions?: ((node: KapiTreeNode<T, Id>) => readonly KapiMenuItem[]) | undefined;
  /** Clases por parte: `classNames={{ row: "mi-fila" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiTreeClassNames | undefined;
  /** Controlado: ids seleccionados (mismo nombre que en `KapiTable`). Sin `multiple` hay a lo sumo uno. */
  selectedIds?: readonly NoInfer<Id>[] | undefined;
  /** Seleccionados al inicio cuando no es controlado. */
  defaultSelectedIds?: readonly NoInfer<Id>[] | undefined;
  /** Nueva selección (controlado o no) y el nodo que la cambió. */
  onSelectedIdsChange?: ((selectedIds: Id[], node: KapiTreeNode<T, Id>) => void) | undefined;
  /** Varios seleccionados a la vez (`aria-multiselectable`): Espacio/Enter/clic alternan. */
  multiple?: boolean | undefined;
  /**
   * Contenido rico del nodo (ícono, contador…). El nombre accesible sale de lo que renderiza. Si incluye
   * controles (un botón, un enlace), Enter/Espacio y el type-ahead sobre ellos no los toma el árbol: se activan
   * de forma nativa. Las flechas, Inicio/Fin y `*` siguen siendo del árbol (mueven el foco entre nodos), así que
   * un control que las necesite (un input con cursor, un slider) debe frenar su propagación con `stopPropagation`.
   * Un clic en ellos sí llega a la fila (que selecciona): usa `stopPropagation` para evitarlo.
   */
  renderLabel?: ((node: KapiTreeNode<T, Id>) => ReactNode) | undefined;
  /**
   * Ícono antes del nombre de cada nodo (o `null`). Decorativo: los lectores de pantalla no lo leen. Al
   * renombrar queda en su lugar, cosa que uno puesto en `renderLabel` no hace.
   */
  renderIcon?: ((node: KapiTreeNode<T, Id>) => ReactNode) | undefined;
  /**
   * Buscador arriba del árbol: deja los nodos cuyo `label` coincide, sin distinguir acentos ni mayúsculas, con
   * sus ancestros abiertos. Al borrarlo vuelve lo que estaba abierto: lo que se abre o se cierra buscando no
   * llama a `onExpandedIdsChange`. Busca entre los nodos ya cargados, y mientras tanto no se reordena.
   */
  searchable?: boolean | undefined;
  /**
   * Con `searchable` y una rama abierta (`opensAsBranch`), dónde busca: `branch` en esa rama; `all` en todo el árbol,
   * con el camino de cada coincidencia. Elegir un resultado abre la rama donde está, y borrar la búsqueda la muestra.
   * @default "branch"
   */
  searchScope?: "branch" | "all" | undefined;
  /**
   * Al montar y cuando cambia la selección, corre la lista hasta el nodo elegido si no está a la vista. Mueve sólo el
   * panel donde scrollea, nunca la página, y no abre lo que está cerrado: espera a que el nodo se dibuje.
   */
  revealSelected?: boolean | undefined;
  /**
   * Nodos en los que se entra en vez de desplegarlos: el árbol muestra sólo esa rama, con su nombre de título y
   * un botón para volver. Elegir uno lo selecciona y entra. `level` cuenta desde la raíz: `(_, level) => level === 1`
   * abre así cada sección. Los demás nodos se despliegan como siempre; una hoja nunca es una rama.
   */
  opensAsBranch?: KapiTreeOpensAsBranch<T, NoInfer<Id>> | undefined;
  /**
   * Con `opensAsBranch`: entra de a una rama sólo si el lugar del árbol mide menos de estos px; con más ancho, el
   * árbol se despliega como siempre. Sin esta prop, `opensAsBranch` vale en cualquier ancho.
   */
  branchBelow?: number | undefined;
  /** Controlado: la rama abierta (`null`: el árbol entero). La de una página sale de `treeBranchOf`. */
  branchId?: NoInfer<Id> | null | undefined;
  /** Rama inicial cuando no es controlado. Sin ella, la del nodo seleccionado al montar. */
  defaultBranchId?: NoInfer<Id> | null | undefined;
  /** Se entró en una rama o se volvió (`null`: al árbol entero). */
  onBranchIdChange?: ((branchId: Id | null) => void) | undefined;
  /**
   * Cuántos niveles corren hacia adentro; de ahí en más los nodos se alinean con ese, así un panel angosto no se
   * queda sin lugar para los nombres.
   * @default 3
   */
  maxIndent?: number | undefined;
  /** Textos fijos (clave `tree`). */
  labels?: KapiLabelsOverride<KapiTreeLabels> | undefined;
  /** Ref al `<ul role="tree">`. */
  ref?: Ref<HTMLUListElement> | undefined;
  /**
   * Árbol virtual: los nodos visibles se dibujan como una lista plana (con `aria-level`, `aria-setsize` y
   * `aria-posinset`) y sólo los que están a la vista, con alto medido por fila. El `<ul role="tree">` pasa a
   * scrollear dentro de `maxHeight`. Teclado, type-ahead y selección no cambian.
   */
  virtual?: boolean | undefined;
  /**
   * Con `virtual`: alto máximo del árbol (px o cualquier largo CSS), donde scrollea.
   * @default 400
   */
  maxHeight?: number | string | undefined;
  /**
   * Las etiquetas largas se parten en renglones en vez de cortarse con «…»: para un árbol de navegación
   * donde el nombre entero es lo que dice a dónde lleva. El chevron queda alineado con el primer renglón.
   */
  wrap?: boolean | undefined;
  /**
   * Una línea vertical por grupo, bajo el chevron del padre: en un árbol hondo se ve a qué rama pertenece
   * cada nodo. Sin efecto con `virtual`, que dibuja la lista plana.
   */
  guides?: boolean | undefined;
  /** Los nodos de primer nivel pesan más (seminegrita, tinta plena): son el mapa de secciones del árbol. */
  strongRoots?: boolean | undefined;
  /**
   * Además del fondo, el nodo seleccionado lleva una barra del color primario al inicio de su
   * resaltado: la página actual se ve de reojo en un índice largo.
   */
  markSelected?: boolean | undefined;
};

const NO_IDS: ReadonlySet<string> = new Set();
/** Alto estimado de un nodo del árbol virtual (una línea, `--kapi-ctl-h-sm` + separación), en px. */
const VIRTUAL_NODE_ESTIMATE = 37;
/** Alto visible de respaldo del árbol virtual mientras no se pudo medir. */
const VIRTUAL_VIEW_HEIGHT = 400;

/**
 * Árbol (WAI-ARIA APG, Tree View): `tree` / `treeitem` / `group` con nivel, posición y tabindex itinerante.
 * Flechas recorren y abren/cierran, Home/End, Enter/Espacio seleccionan, `*` expande los hermanos y escribir
 * salta al nodo que empieza con ese texto. Los hijos diferidos se piden en `onExpand`.
 */
export function KapiTree<T = unknown, Id extends string = string>({
  nodes,
  expandedIds,
  defaultExpandedIds,
  onExpandedIdsChange,
  onExpand,
  loadChildren,
  onReorder,
  onRename,
  nodeActions,
  classNames,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  multiple = false,
  renderLabel,
  renderIcon,
  searchable = false,
  searchScope = "branch",
  revealSelected = false,
  opensAsBranch: opensAsBranchProp,
  branchBelow,
  branchId: branchIdProp,
  defaultBranchId,
  onBranchIdChange,
  maxIndent = 3,
  labels,
  virtual = false,
  maxHeight = VIRTUAL_VIEW_HEIGHT,
  wrap = false,
  guides = false,
  strongRoots = false,
  markSelected = false,
  className,
  style,
  ref,
  onKeyDown,
  onFocus,
  onMouseOver,
  onMouseLeave,
  onBlur,
  ...rest
}: KapiTreeProps<T, Id>) {
  // La lógica pura trabaja con ids `string`; los nodos que recorre son los de `nodes`, así que volver a
  // `Node`/`Id` en el borde (callbacks y estado) es seguro.
  type Node = KapiTreeNode<T, Id>;
  const tx = useLabels("tree", DEFAULT_TREE_LABELS, labels);
  const uid = useId();
  const [keptExpanded, commitKept] = useControllableState<readonly Id[], Id[]>(
    expandedIds,
    () => defaultExpandedIds ?? [],
    onExpandedIdsChange
  );
  const [selected, commitSelected] = useControllableState<readonly Id[], Id[]>(
    selectedIds,
    () => defaultSelectedIds ?? []
  );
  const [branchId, commitBranch] = useControllableState<Id | null>(
    branchIdProp,
    () => {
      if (defaultBranchId !== undefined) return defaultBranchId;
      const first = selected[0];
      return opensAsBranchProp && first !== undefined ? treeBranchOf(nodes, first, opensAsBranchProp) : null;
    },
    onBranchIdChange
  );
  /* `branchBelow` mide el lugar (el padre) y no el árbol, que se oculta mientras una rama no tiene qué mostrar. */
  const treeRef = useRef<HTMLUListElement>(null);
  const mergedRef = useMergedRefs(ref, treeRef);
  const placeRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    placeRef.current = treeRef.current?.parentElement ?? null;
  }, []);
  const narrow = useNarrowerThan(placeRef, branchBelow ?? 0, branchBelow !== undefined);
  const opensAsBranch = branchBelow === undefined || narrow ? opensAsBranchProp : undefined;
  const [focusId, setFocusId] = useState<string | null>(null);
  /* La etiqueta cortada que se está mirando: un solo tooltip para todo el árbol, no uno por nodo. */
  const [cut, setCut] = useState<{ labelId: string; label: string } | null>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const typeahead = useTypeahead(TYPEAHEAD_MS);

  /* El anuncio de un movimiento (`onReorder`). Vive en una región viva propia, hermana del `<ul>`:
     un `<span>` adentro de `role="tree"` no es un hijo válido del rol y axe lo marca. */
  const [moved, setMoved] = useState("");
  /* El menú de acciones (`nodeActions`) es UNO solo, no uno por nodo: se portalea igual y montar N
     menús cerrados es puro peso. Guarda el nodo para que la acción elegida sepa sobre cuál se la
     pidió. */
  const [actionsAt, setActionsAt] = useState<{ x: number; y: number; node: Node } | null>(null);
  /* Renombrar (`onRename`): el id en edición, el ref al campo para enfocarlo al abrir, y una
     bandera para que `onBlur` sepa si viene de un Escape. Enter y Escape hacen `blur()` y
     confirmar/cancelar pasa SIEMPRE por `onBlur`: con un camino por tecla más el de salir del
     campo, un Enter confirmaría dos veces. */
  const [renaming, setRenaming] = useState<string | null>(null);
  const renameField = useRef<HTMLInputElement>(null);
  const renameCancelled = useRef(false);
  useEffect(() => {
    if (renaming === null) return;
    const el = renameField.current;
    if (!el) return;
    el.focus();
    // Seleccionado: renombrar casi siempre es reemplazar, no corregir una letra.
    el.select();
  }, [renaming]);
  /* `loadChildren`: una carga por nodo, cada una con su propio aborto. */
  const [loads, setLoads] = useState<ReadonlyMap<string, KapiTreeLoad>>(() => new Map());
  const aborters = useRef(new Map<string, AbortController>());
  /* El cleanup corre al desmontar y nada más (sin deps), así que aborta lo que quedó en vuelo. No hay
     `setLoads` acá: el componente se va, y escribirle estado a un árbol desmontado avisa en consola. */
  useEffect(
    () => () => {
      aborters.current.forEach((a) => a.abort());
      aborters.current.clear();
    },
    []
  );
  const writeLoad = (id: string, load: KapiTreeLoad | null) =>
    setLoads((prev) => {
      const next = new Map(prev);
      if (load === null) next.delete(id);
      else next.set(id, load);
      return next;
    });
  const startLoad = (node: Node) => {
    if (!loadChildren) return;
    aborters.current.get(node.id)?.abort();
    const aborter = new AbortController();
    aborters.current.set(node.id, aborter);
    writeLoad(node.id, { status: "loading" });
    /* `Promise.resolve().then(...)` y no la llamada pelada: un `loadChildren` que NO es async y tira
       al validar (antes de armar el pedido) tiraría SINCRÓNICAMENTE desde acá. La excepción se
       escaparía del handler de teclado o de click, el nodo quedaría con el spinner y `aria-busy`
       para siempre —`needsChildren` ve `loading: true` y no vuelve a pedir— y no habría ni error ni
       «Reintentar». El README promete que un throw se trata como error, y así lo cumple. */
    Promise.resolve()
      .then(() => loadChildren(node, { signal: aborter.signal }))
      .then(
        (children) => {
          /* Sólo escribe la carga VIGENTE. Una abortada ya no le interesa a nadie —el nodo se colapsó o el
           árbol se fue— y escribirla reviviría hijos que el usuario cerró. */
          if (aborter.signal.aborted) return;
          aborters.current.delete(node.id);
          writeLoad(node.id, { status: "done", children });
        },
        () => {
          /* Un aborto llega por acá como rechazo, y NO es un error que mostrar: no falló nada, se canceló.
           Dejarlo pasar pondría un «Reintentar» en un nodo que el usuario acaba de cerrar. */
          if (aborter.signal.aborted) return;
          aborters.current.delete(node.id);
          writeLoad(node.id, { status: "error" });
        }
      );
  };
  /** Corta la carga de un nodo y la olvida, así volver a expandirlo la pide de nuevo. */
  const dropLoad = (id: string) => {
    const aborter = aborters.current.get(id);
    /* Se borra la entrada HAYA O NO aborter. En el camino de rechazo el aborter ya se borró, así que
       salir temprano acá dejaba el error puesto: la fila cerrada se quedaba con el «Reintentar» y con
       su `aria-describedby`, y ese botón cargaba hijos en un nodo que seguía cerrado. */
    if (aborter !== undefined) {
      aborter.abort();
      aborters.current.delete(id);
    }
    writeLoad(id, null);
  };

  // Los hijos cargados y el `loading` entran al árbol antes de aplanarlo, así el render no distingue de
  // dónde salieron (ver `withLoadedChildren`).
  const loaded = useMemo(() => withLoadedChildren(nodes, loads), [nodes, loads]);
  /* `searchable`: el árbol pasa a ser el filtrado, con sus propios abiertos (los que muestran cada
     coincidencia, hasta que la persona abre o cierra uno). Los de la app no se tocan. */
  const [query, setQuery] = useState("");
  const [searchExpanded, setSearchExpanded] = useState<readonly Id[] | null>(null);
  const searching = searchable && foldSearchText(query) !== "";
  /* Buscando en todo el árbol no hay rama a la vista: se dibuja entero, con las ramas desplegadas en su lugar. */
  const searchingAll = searching && searchScope === "all" && opensAsBranch !== undefined;
  const openBranch = useMemo(
    () => (opensAsBranch ? branchView(loaded, branchId, opensAsBranch) : null),
    [loaded, branchId, opensAsBranch]
  );
  const branch = searchingAll ? null : openBranch;
  /* Con una rama abierta, el árbol que se dibuja, se recorre y se busca es el de sus hijos. */
  const shown = useMemo(() => (branch ? (branch.node.children ?? []) : loaded), [branch, loaded]);
  const allBranchIds = useMemo(() => branchIdsOf(loaded, opensAsBranch), [loaded, opensAsBranch]);
  const branchIds = searchingAll ? NO_IDS : allBranchIds;
  const found = useMemo(
    () => (searching ? searchTree(shown, query) : { nodes: shown, openIds: [] }),
    [shown, query, searching]
  );
  const resolved = found.nodes;
  const kept = searching ? (searchExpanded ?? found.openIds) : keptExpanded;
  // Una rama nunca se despliega en su lugar, aunque la app la tenga entre las abiertas (los ancestros de la página).
  const expanded = useMemo(
    () => (branchIds.size === 0 ? kept : kept.filter((id) => !branchIds.has(id))),
    [kept, branchIds]
  );
  const search = (next: string) => {
    setQuery(next);
    setSearchExpanded(null);
    // De vuelta en la lista completa, el elegido puede haber quedado lejos.
    if (foldSearchText(next) === "") revealPending.current = revealId;
    setMoved("");
  };
  const visible = useMemo(() => flattenVisible(resolved, expanded), [resolved, expanded]);
  const tabStop = resolveTabStop(nodes, visible, focusId, selected);
  // Índice visible de cada nodo: los ids del DOM salen de acá (un `node.id` con espacios rompería
  // `aria-labelledby`/`aria-describedby`, que son listas separadas por espacios).
  const byId = useMemo(
    () => new Map(visible.map((v, index) => [v.node.id, { ...v, node: v.node as Node, index }])),
    [visible]
  );

  /** Aplica los expandidos y pide los hijos de los nodos abiertos que todavía no los tienen. */
  const revealPending = useRef<Id | null>(null);
  const setExpanded = (next: Id[], opened: Node[]) => {
    // Abrir o cerrar algo es estar mirando otra cosa: ya no se lleva la lista hasta el elegido.
    revealPending.current = null;
    if (searching) setSearchExpanded(next);
    else commitKept(next);
    // `loadChildren` gana: con las dos puestas, un consumidor que está migrando dispararía dos cargas.
    opened.filter(needsChildren).forEach((n) => (loadChildren ? startLoad(n) : onExpand?.(n)));
  };

  const canToggle = (node: Node) => !node.disabled && isExpandable(node);
  const expandNode = (node: Node) => {
    if (!canToggle(node) || expanded.includes(node.id)) return;
    if (branchIds.has(node.id)) {
      enterBranch(node);
      return;
    }
    setExpanded([...kept, node.id], [node]);
  };
  const collapseNode = (node: Node) => {
    if (!canToggle(node) || !expanded.includes(node.id)) return;
    // Nadie espera ya esos hijos: se corta el pedido en vuelo y se olvida el error, si hubo.
    if (loads.get(node.id)?.status !== "done") dropLoad(node.id);
    setExpanded(
      kept.filter((id) => id !== node.id),
      []
    );
  };

  const toggleNode = (node: Node) => {
    if (expanded.includes(node.id)) collapseNode(node);
    else expandNode(node);
  };

  const select = (node: Node) => {
    if (node.disabled) return;
    const next = toggleSelectedId(selected, node.id, multiple);
    commitSelected(next);
    onSelectedIdsChange?.(next, node);
  };
  /** Elegir un nodo de la lista; en una rama, además, se entra. */
  const activate = (node: Node) => {
    select(node);
    if (node.disabled) return;
    if (allBranchIds.has(node.id)) enterBranch(node);
    else if (searchingAll && opensAsBranch) {
      const home = treeBranchOf(loaded, node.id, opensAsBranch);
      branchSelection.current = node.id;
      if (home !== branchId) commitBranch(home);
    }
  };

  /* ---- virtualización: ventana sobre los nodos visibles (motor compartido: useVirtualList) ---- */
  const visibleKeys = useMemo(
    () => (virtual ? visible.map((v) => v.node.id) : undefined),
    [virtual, visible]
  );
  const list = useVirtualList({
    enabled: virtual,
    count: visible.length,
    scrollRef: treeRef,
    estimate: VIRTUAL_NODE_ESTIMATE,
    measure: true,
    keys: visibleKeys,
    fallbackViewHeight: VIRTUAL_VIEW_HEIGHT
  });
  /* Nodo a enfocar en cuanto esté dibujado (con `virtual` puede estar fuera de la ventana). */
  const pendingFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = pendingFocus.current;
    const el = id === null ? undefined : items.current.get(id);
    if (!el) return;
    pendingFocus.current = null;
    el.focus();
  });

  /* `revealSelected`: el último elegido queda pendiente hasta que está dibujado. */
  const revealId = revealSelected ? (selected.at(-1) ?? null) : null;
  const lastReveal = useRef<{ id: Id | null; selected: readonly Id[] }>({ id: null, selected: [] });
  useLayoutEffect(() => {
    const before = lastReveal.current;
    lastReveal.current = { id: revealId, selected };
    // Si ya estaba elegido, pasó a ser el último porque se desmarcó otro: la lista no se mueve.
    if (revealId !== before.id)
      revealPending.current = revealId !== null && before.selected.includes(revealId) ? null : revealId;
    const id = revealPending.current;
    const index = id === null ? undefined : byId.get(id)?.index;
    if (id === null || index === undefined) return;
    revealPending.current = null;
    if (virtual) {
      list.scrollToIndex(index);
      return;
    }
    const row = items.current.get(id);
    const scroller = row && scrollerOf(row);
    if (scroller) revealInScroller(row, scroller);
  });

  const focusNode = (id: string) => {
    setFocusId(id);
    const el = items.current.get(id);
    if (virtual) {
      const index = byId.get(id)?.index;
      if (index !== undefined) list.scrollToIndex(index);
    }
    if (el) el.focus();
    else pendingFocus.current = id;
  };

  /* ---- ramas (`opensAsBranch`) ---- */
  const titleRef = useRef<HTMLButtonElement>(null);
  const titlePending = useRef(false);
  useLayoutEffect(() => {
    if (!titlePending.current || !titleRef.current) return;
    titlePending.current = false;
    titleRef.current.focus();
  });
  /* Con `branchBelow`, la persona no pierde dónde está al cambiar el ancho: al ensanchar, la rama queda desplegada;
     al angostar, se abre la del nodo elegido si cambió mientras tanto. */
  const branchSelection = useRef(selected[0]);
  const onNarrowChange = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    onNarrowChange.current = () => {
      if (branchBelow === undefined || !opensAsBranchProp) return;
      if (!narrow) {
        const path = branchId === null ? [] : (findNodePath<Node>(loaded, branchId) ?? []);
        const closed = path.map((n) => n.id).filter((id) => !keptExpanded.includes(id));
        if (closed.length > 0) commitKept([...keptExpanded, ...closed]);
        return;
      }
      const first = selected[0];
      if (branchIdProp !== undefined || first === undefined || first === branchSelection.current) return;
      branchSelection.current = first;
      commitBranch(treeBranchOf(loaded, first, opensAsBranchProp));
    };
  });
  const wasNarrow = useRef(narrow);
  useLayoutEffect(() => {
    if (wasNarrow.current === narrow) return;
    wasNarrow.current = narrow;
    onNarrowChange.current();
  }, [narrow]);
  const enterBranch = (node: Node) => {
    const first = node.children?.[0]?.id;
    // El foco sigue a la persona sólo cuando entró ella: un `branchId` que cambia la app no lo mueve.
    if (first === undefined) titlePending.current = true;
    else pendingFocus.current = first;
    if (query !== "") search("");
    setCut(null);
    branchSelection.current = selected[0];
    commitBranch(node.id);
  };
  const leaveBranch = () => {
    if (!branch) return;
    const { node, parent, between } = branch;
    if (loads.get(node.id)?.status !== "done") dropLoad(node.id);
    const closed = between.filter((id) => !keptExpanded.includes(id));
    if (closed.length > 0) commitKept([...keptExpanded, ...closed]);
    pendingFocus.current = node.id;
    if (query !== "") search("");
    setCut(null);
    branchSelection.current = selected[0];
    commitBranch(parent?.id ?? null);
  };
  /* Los hijos de una rama diferida se piden al abrirla, venga de la persona o de `branchId`. */
  const loadBranch = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    loadBranch.current = () => {
      if (!openBranch || !needsChildren(openBranch.node)) return;
      if (loadChildren) startLoad(openBranch.node);
      else onExpand?.(openBranch.node);
    };
  });
  const openBranchId = openBranch?.node.id ?? null;
  useEffect(() => {
    if (openBranchId !== null) loadBranch.current();
  }, [openBranchId]);

  /** Muestra el nombre entero de la fila que se mira o tiene el foco, si no entra. */
  const showCut = (target: EventTarget) => {
    const row = (target as Element).closest?.("[data-tree-id]");
    const label = row?.querySelector<HTMLElement>(".kapi-tree__label");
    const info = byId.get(row?.getAttribute("data-tree-id") ?? "");
    const next = label && info && label.scrollWidth > label.clientWidth + 1 ? label.id : null;
    setCut((prev) =>
      prev?.labelId === (next ?? undefined)
        ? prev
        : next && info
          ? { labelId: next, label: info.node.label }
          : null
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    /* Reordenar va ANTES del descarte de modificadores, que es lo que deja libre a `Alt+Flechas`:
       ninguna de las diez teclas del patrón las usa. Si no hay movimiento posible (el borde del
       nivel, un nodo deshabilitado, o nadie pidió reordenar) no se llama a `preventDefault` y el
       atajo sigue siendo de la app. */
    if (onReorder && !searching && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      const node = delta === 0 || tabStop === null ? undefined : byId.get(tabStop)?.node;
      /* Se BUSCA sobre `loaded` (el árbol entero, no sólo la rama abierta) y se ENTREGA sin el `loading` de la proyección: las dos cosas, y
         por motivos opuestos.
         Buscar contra `nodes` no alcanza: un hijo que vino de `loadChildren` existe sólo en la
         proyección, así que `moveSibling` no lo encontraría y Alt+Flecha sobre él no haría nada.
         Entregar la proyección tal cual tampoco: el consumidor la guarda en sus `nodes` —como dicen
         el README y el demo— y después la proyección respeta ese `loading`, dejando el spinner y el
         `aria-busy` encendidos para siempre. Los hijos cargados sí viajan: son el dato que se acaba
         de reordenar. */
      const movimiento = node && !node.disabled ? moveSibling(loaded, node.id, delta) : null;
      if (movimiento && node) {
        event.preventDefault();
        onReorder(withoutProjectedLoading(movimiento.nodes, loads, indexById(nodes)), movimiento.detail);
        setMoved(
          tx.moved
            .replace("{label}", node.label)
            .replace("{n}", String(movimiento.detail.to + 1))
            .replace("{total}", String(movimiento.detail.total))
        );
        /* No hace falta reenfocar: los `<li>` llevan `key={node.id}`, así que React MUEVE el nodo del
           DOM en vez de recrearlo y el foco se queda con él. Comprobado mutando en los dos sentidos:
           agregar un `focusNode` acá no cambia ningún test, y pasar la `key` al índice pone en rojo
           el test del foco. Lo que sostiene esto es la `key`, no una llamada. */
      }
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && branch) {
      event.preventDefault();
      leaveBranch();
      return;
    }
    const current = tabStop;
    if (current === null) return;
    if (event.key === "F2" && onRename) {
      const node = byId.get(current)?.node;
      if (node && !node.disabled) {
        event.preventDefault();
        setRenaming(node.id);
      }
      return;
    }
    // Enter/Espacio y el type-ahead sólo sobre el treeitem: dentro de un control de `renderLabel` actúan nativos.
    const onItem = (event.target as HTMLElement).getAttribute("role") === "treeitem";
    const activates = event.key === "Enter" || event.key === " ";
    if (!onItem && (activates || isTypeaheadKey(event.key))) return;
    if (TREE_KEYS.has(event.key)) {
      event.preventDefault();
      /* `resolved` y no `nodes`: desde que hay hijos cargados, el árbol de verdad es el proyectado.
         Hoy da lo mismo —`nodes` se usa sólo para los hermanos raíz de `*`, y una raíz con
         `hasChildren` es expandible en los dos— pero mezclar los dos árboles es el tipo de
         diferencia que no se nota hasta que alguien use `nodes` para otra cosa acá. */
      const action = treeKeyAction({
        key: logicalKeyOf(event),
        nodes: resolved,
        visible,
        focusId: current,
        expanded
      });
      if (!action) {
        // En el primer nivel de una rama, la flecha que cierra ya no tiene qué cerrar: vuelve.
        if (branch && logicalKeyOf(event) === "ArrowLeft") leaveBranch();
        return;
      }
      switch (action.type) {
        case "focus":
          focusNode(action.id);
          break;
        case "select": {
          const node = byId.get(action.id)?.node;
          if (node) activate(node);
          break;
        }
        case "expand": {
          const node = byId.get(action.id)?.node;
          if (node) expandNode(node);
          break;
        }
        case "collapse": {
          const node = byId.get(action.id)?.node;
          if (node) collapseNode(node);
          break;
        }
        case "expandMany": {
          const ids = (action.ids as Id[]).filter((id) => !expanded.includes(id) && !branchIds.has(id));
          const opened = ids.flatMap((id) => byId.get(id)?.node ?? []);
          setExpanded([...kept, ...ids], opened);
          break;
        }
      }
      return;
    }
    if (!isTypeaheadKey(event.key)) return;
    const from = byId.get(current)?.index;
    if (from === undefined) return;
    const match = matchTypeahead(visible, from, typeahead(event.key));
    if (match) {
      event.preventDefault();
      focusNode(match);
    }
  };

  const handleFocus = (event: FocusEvent<HTMLUListElement>) => {
    onFocus?.(event);
    // Virtual: el nodo itinerante quedó fuera de la ventana y el foco llegó al árbol; se lo pasa al nodo.
    if (virtual && event.target === event.currentTarget && tabStop !== null) {
      focusNode(tabStop);
      return;
    }
    const id = (event.target as HTMLElement).dataset.treeId;
    if (id !== undefined) setFocusId(id);
    showCut(event.target);
  };

  const renderItem = (node: Node, vindex?: number): ReactNode => {
    const info = byId.get(node.id);
    if (!info) return null;
    const isBranch = branchIds.has(node.id);
    const expandable = isExpandable(node);
    const isOpen = expandable && expanded.includes(node.id);
    const isSelected = selected.includes(node.id);
    const loading = expandable && node.loading === true;
    const failed = loads.get(node.id)?.status === "error";
    const editing = renaming === node.id;
    // Un nodo deshabilitado no se renombra ni se mueve; tampoco se le ofrecen acciones.
    const acciones = node.disabled ? [] : (nodeActions?.(node) ?? []);
    const labelId = `${uid}-l-${info.index}`;
    const loadingId = `${uid}-w-${info.index}`;
    const errorId = `${uid}-e-${info.index}`;
    const icon = renderIcon?.(node);
    const countId = `${uid}-n-${info.index}`;
    const branchHintId = `${uid}-b-${info.index}`;
    return (
      /*
       * El `<li>` es un envoltorio SIN rol y el `treeitem` es el div de adentro, que contiene sólo
       * la fila. Antes el rol vivía en el `<li>`, y como el grupo de hijos va adentro del `<li>`
       * (es la única anidación válida en HTML), el texto del nodo incluía el de toda su rama:
       * «Tecnología» se llamaba «Tecnología» pero su texto visible era «TecnologíaTecnología de
       * SistemasTecnología Civil». Eso es `label-content-name-mismatch` (serious, WCAG 2.5.3), y
       * para quien maneja por voz significa que el comando no engancha con la rama que ve.
       *
       * Sacar el grupo de adentro del treeitem es seguro ACÁ, y no lo sería en cualquier árbol: la
       * jerarquía no se deduce del anidado, la declara el componente con `aria-level`,
       * `aria-setsize` y `aria-posinset` en cada nodo. La prueba está en el propio modo virtual,
       * que ya dibuja la lista entera PLANA, sin un solo `role="group"`, y se anuncia bien.
       */
      /* El nivel va en el `<li>` y no en la fila: la fila lo hereda para su sangría y el grupo de
         hijos, que es hermano de la fila, lo hereda del padre para dibujar su guía (`guides`). */
      <li key={node.id} role="none" style={{ "--kapi-tree-level": info.level } as CSSProperties}>
        <div
          ref={(el) => {
            if (el) items.current.set(node.id, el);
            else items.current.delete(node.id);
          }}
          role="treeitem"
          data-tree-id={node.id}
          data-vindex={vindex}
          {...slot(
            TREE_SLOTS,
            "item",
            classNames,
            isSelected && "kapi-tree__item--selected",
            isOpen && "kapi-tree__item--open",
            node.separatorBefore && info.posInSet > 1 && "kapi-tree__item--separated"
          )}
          aria-labelledby={node.count === undefined ? labelId : `${labelId} ${countId}`}
          aria-describedby={loading ? loadingId : failed ? errorId : isBranch ? branchHintId : undefined}
          aria-level={info.level}
          aria-setsize={info.setSize}
          aria-posinset={info.posInSet}
          aria-expanded={expandable && !isBranch ? isOpen : undefined}
          aria-selected={isSelected}
          aria-disabled={node.disabled || undefined}
          aria-busy={loading || undefined}
          tabIndex={tabStop === node.id ? 0 : -1}
        >
          <div {...slot(TREE_SLOTS, "row", classNames)} onClick={() => activate(node)}>
            {expandable ? (
              <span
                {...slot(TREE_SLOTS, "toggle", classNames)}
                aria-hidden="true"
                onClick={(event: MouseEvent) => {
                  event.stopPropagation();
                  toggleNode(node);
                }}
              >
                <ChevronRight
                  {...slot(TREE_SLOTS, "chevron", classNames, "kapi-flip-rtl")}
                  size={16}
                  strokeWidth={2.2}
                />
              </span>
            ) : (
              <span
                {...slot(TREE_SLOTS, "toggle", classNames, "kapi-tree__toggle--leaf")}
                aria-hidden="true"
              />
            )}
            {icon != null && (
              <span {...slot(TREE_SLOTS, "icon", classNames)} aria-hidden="true">
                {icon}
              </span>
            )}
            {/* La etiqueta NO se desmonta al editar: `aria-labelledby` del treeitem apunta acá, y
                sin ella el nodo se queda sin nombre accesible justo mientras se lo renombra. */}
            <span
              id={labelId}
              {...(editing ? { className: "kapi-tree__sr" } : slot(TREE_SLOTS, "label", classNames))}
              aria-hidden={editing || undefined}
            >
              {renderLabel ? renderLabel(node) : node.label}
            </span>
            {editing && (
              <input
                ref={renameField}
                {...slot(TREE_SLOTS, "rename", classNames)}
                defaultValue={node.label}
                aria-label={tx.rename}
                /* El campo se queda con TODAS sus teclas. Sin esto, escribir dispara el type-ahead
                   del árbol, `Home` salta al primer nodo y las flechas mueven el foco fuera de lo
                   que estás escribiendo. Y el Escape que cancela no sube al modal que lo contiene,
                   que si no cerraría el diálogo entero. */
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === "Enter") event.currentTarget.blur();
                  else if (event.key === "Escape") {
                    event.preventDefault();
                    renameCancelled.current = true;
                    event.currentTarget.blur();
                  }
                }}
                onBlur={(event) => {
                  const next = event.currentTarget.value.trim();
                  const cancelado = renameCancelled.current;
                  renameCancelled.current = false;
                  setRenaming(null);
                  // Vacío no es un nombre, y el mismo de antes no es un cambio: nada que persistir.
                  if (!cancelado && next !== "" && next !== node.label) onRename?.(node, next);
                  /* Se devuelve el foco al nodo SÓLO si no se está yendo a otra parte. Llamarlo
                     siempre hacía que el árbol se robara el foco de vuelta: con Tab no se podía
                     salir, y clickear un control de afuera lo perdía. Con Enter y con Escape el
                     campo se va por `blur()`, sin destino, y ahí sí corresponde volver al nodo. */
                  const destino = event.relatedTarget;
                  const seVa =
                    destino instanceof globalThis.Node &&
                    event.currentTarget.closest('[role="tree"]')?.contains(destino) !== true;
                  if (!seVa) focusNode(node.id);
                }}
                // La fila entera selecciona al clickearla; editar el texto no es elegir el nodo.
                onClick={(event: MouseEvent) => event.stopPropagation()}
              />
            )}
            {node.count !== undefined && (
              <span id={countId} {...slot(TREE_SLOTS, "count", classNames)}>
                {node.count}
              </span>
            )}
            {isBranch && (
              <span id={branchHintId} className="kapi-tree__sr">
                {tx.opensBranch}
              </span>
            )}
            {loading && (
              <>
                <span
                  {...slot(TREE_SLOTS, "spinner", classNames, "kapi-spinner kapi-spinner--sm")}
                  aria-hidden="true"
                />
                <span id={loadingId} className="kapi-tree__sr">
                  {tx.loading}
                </span>
              </>
            )}
            {failed && (
              <>
                {/* El texto del error va a `aria-describedby` del treeitem, no al botón: quien escucha el
                    nodo se entera de que falló, y el botón se anuncia por lo que hace. */}
                <span id={errorId} className="kapi-tree__sr">
                  {tx.error}
                </span>
                <KapiButton
                  tone="danger"
                  variant="ghost"
                  size="sm"
                  {...slot(TREE_SLOTS, "retry", classNames)}
                  /* El clic no debe seleccionar el nodo: la fila entera es un `onClick` que selecciona. */
                  onClick={(event: MouseEvent) => {
                    event.stopPropagation();
                    startLoad(node);
                  }}
                >
                  {tx.retry}
                </KapiButton>
              </>
            )}
            {acciones.length > 0 && (
              <button
                type="button"
                {...slot(TREE_SLOTS, "actions", classNames)}
                /* Itinerante como los nodos: con un botón tabulable por fila, cruzar un árbol de
                   10.000 nodos serían 10.000 Tabs. Se llega al nodo con las flechas y al botón con
                   Tab. */
                tabIndex={tabStop === node.id ? 0 : -1}
                aria-label={tx.actions.replace("{label}", node.label)}
                onClick={(event: MouseEvent) => {
                  // La fila entera selecciona: abrir el menú de un nodo no es elegir el nodo.
                  event.stopPropagation();
                  const caja = event.currentTarget.getBoundingClientRect();
                  /* Un Enter sobre un botón genera un click SIN coordenadas. Posicionar el menú con
                     eso lo manda a la esquina de la pantalla, lejos del nodo que lo abrió. */
                  const desdeTeclado = event.clientX === 0 && event.clientY === 0;
                  setActionsAt({
                    x: desdeTeclado ? caja.left : event.clientX,
                    y: desdeTeclado ? caja.bottom : event.clientY,
                    node
                  });
                }}
              >
                <MoreHorizontal size={16} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
        {/* Virtual: los hijos van en la lista plana, no anidados. */}
        {vindex === undefined && isOpen && node.children?.length ? (
          <ul
            role="group"
            {...slot(
              TREE_SLOTS,
              "group",
              classNames,
              // Alineado con su padre por el tope de sangría: la guía pasaría por encima de los chevrones.
              info.level > maxIndent && "kapi-tree__group--flat"
            )}
          >
            {renderNodes(node.children)}
          </ul>
        ) : null}
      </li>
    );
  };

  const renderNodes = (list: readonly Node[]): ReactNode => list.map((node) => renderItem(node));

  /** Virtual: los nodos visibles `[start, end)` en una lista plana, entre dos rellenos. */
  const renderWindow = (): ReactNode => (
    <>
      {list.padTop > 0 && (
        <li role="none" aria-hidden className="kapi-tree__pad" style={{ height: list.padTop }} />
      )}
      {visible.slice(list.start, list.end).map((v, i) => renderItem(v.node as Node, list.start + i))}
      {list.padBottom > 0 && (
        <li role="none" aria-hidden className="kapi-tree__pad" style={{ height: list.padBottom }} />
      )}
    </>
  );

  // Virtual con el nodo itinerante fuera de la ventana: el árbol mismo recibe el Tab y lo pasa al nodo.
  const tabStopDrawn =
    !virtual ||
    (() => {
      const index = tabStop === null ? undefined : byId.get(tabStop)?.index;
      return index === undefined || (index >= list.start && index < list.end);
    })();

  const nothing = searching && visible.length === 0;
  const titleId = `${uid}-title`;
  const branchFailed = branch !== null && loads.get(branch.node.id)?.status === "error";

  const searchField = searchable && (
    <div {...slot(TREE_SLOTS, "search", classNames)}>
      <KapiInput
        type="search"
        size="sm"
        aria-label={tx.search}
        placeholder={tx.searchPlaceholder}
        spellCheck={false}
        startIcon={<Search />}
        clearable
        value={query}
        onChange={(event) => search(event.target.value)}
        onClear={() => search("")}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" || tabStop === null) return;
          event.preventDefault();
          focusNode(tabStop);
        }}
      />
    </div>
  );

  return (
    <>
      {/* Buscando en todo el árbol el encabezado de la rama se va: el buscador, arriba, no se mueve. */}
      {searchScope === "all" && searchField}
      {branch && (
        <TreeBranchHeader
          classNames={classNames}
          backLabel={branch.parent ? tx.back.replace("{label}", branch.parent.label) : tx.backToStart}
          title={branch.node.label}
          titleId={titleId}
          titleRef={titleRef}
          selected={selected.includes(branch.node.id)}
          onBack={leaveBranch}
          onTitle={() => select(branch.node)}
        />
      )}
      {searchScope === "branch" && searchField}
      {branch?.node.loading && <p {...slot(TREE_SLOTS, "empty", classNames)}>{tx.loading}</p>}
      {branchFailed && branch && (
        <div {...slot(TREE_SLOTS, "empty", classNames)}>
          <p className="kapi-tree__error">{tx.error}</p>
          <KapiButton
            size="sm"
            {...slot(TREE_SLOTS, "retry", classNames)}
            onClick={() => startLoad(branch.node)}
          >
            {tx.retry}
          </KapiButton>
        </div>
      )}
      {nothing && <p {...slot(TREE_SLOTS, "empty", classNames)}>{tx.noResults}</p>}
      {/* Sin coincidencias se oculta y no se desmonta: la ventana de `virtual` mide este elemento. */}
      <ul
        {...rest}
        {...(nothing || (branch && visible.length === 0) ? { hidden: true } : {})}
        {...(branch ? { "aria-label": undefined, "aria-labelledby": titleId } : {})}
        role="tree"
        aria-multiselectable={multiple || undefined}
        ref={mergedRef}
        {...slot(
          TREE_SLOTS,
          "root",
          classNames,
          virtual && "kapi-tree--virtual",
          wrap && "kapi-tree--wrap",
          guides && !virtual && "kapi-tree--guides",
          strongRoots && "kapi-tree--strong-roots",
          markSelected && "kapi-tree--mark-selected",
          className
        )}
        style={
          {
            "--kapi-tree-max-indent": maxIndent,
            ...(virtual ? { maxHeight } : null),
            ...style
          } as CSSProperties
        }
        {...(tabStopDrawn ? {} : { tabIndex: 0 })}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={(event) => {
          onBlur?.(event);
          setCut(null);
        }}
        onMouseOver={(event) => {
          onMouseOver?.(event);
          showCut(event.target);
        }}
        onMouseLeave={(event) => {
          onMouseLeave?.(event);
          setCut(null);
        }}
        onScroll={virtual ? list.onScroll : undefined}
      >
        {virtual ? renderWindow() : renderNodes(resolved)}
      </ul>
      {/* Siempre en el DOM, aunque vacía: una región viva que se monta junto con su texto no se
          anuncia, porque el lector no tenía nada que observar. Y fuera del `<ul>`, porque los hijos
          válidos de `role="tree"` son `treeitem` y `group`. `position: absolute` la saca del flujo,
          así no se vuelve un ítem del flex o del grid del consumidor. */}
      <span className="kapi-tree__sr" aria-live="polite">
        {nothing ? tx.noResults : branch?.node.loading ? tx.loading : branchFailed ? tx.error : moved}
      </span>
      {/* Apunta a la etiqueta y no al nodo: su nombre accesible ya es ese texto, no hace falta describirlo. */}
      {cut && <KapiTooltip key={cut.labelId} target={cut.labelId} label={cut.label} opened prefer="bottom" />}
      {actionsAt !== null && (
        <KapiContextMenu
          open
          x={actionsAt.x}
          y={actionsAt.y}
          items={nodeActions?.(actionsAt.node) ?? []}
          onClose={() => setActionsAt(null)}
        />
      )}
    </>
  );
}
