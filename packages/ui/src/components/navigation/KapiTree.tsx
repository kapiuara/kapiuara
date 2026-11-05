import {
  useId,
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
import { ChevronRight } from "lucide-react";
import {
  flattenVisible,
  isExpandable,
  matchTypeahead,
  needsChildren,
  TREE_KEYS,
  resolveTabStop,
  toggleSelectedId,
  treeKeyAction,
  type KapiTreeNode
} from "./treeLogic";
import "./navigation.css";
import { joinClasses } from "../rootProps";
import { useTypeahead } from "../../hooks/useTypeahead";
import { useControllableState } from "../../hooks/useControllableState";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiTreeLabels = {
  /** Descripción de un nodo mientras carga sus hijos. */
  loading: string;
};

export const DEFAULT_TREE_LABELS: KapiTreeLabels = { loading: "Cargando…" };

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ul role="tree">`. `T` (el `data` de los
 * nodos) e `Id` se infieren de `nodes`, sin escribir los argumentos de tipo.
 */
export type KapiTreeProps<T = unknown, Id extends string = string> = Omit<
  HTMLAttributes<HTMLUListElement>,
  "children" | "onSelect" | "defaultValue" | "onChange"
> & {
  /** Nodos raíz del árbol, con sus hijos anidados (o cargados al expandir con `onExpand`). */
  nodes: KapiTreeNode<T, Id>[];
  /** Controlado: ids expandidos (mismo nombre que en `KapiTable`). */
  expandedIds?: Id[] | undefined;
  /** Expandidos al inicio cuando no es controlado. */
  defaultExpandedIds?: Id[] | undefined;
  /** Nueva lista de expandidos (controlado o no). */
  onExpandedIdsChange?: ((expandedIds: Id[]) => void) | undefined;
  /**
   * Nombre anterior de `expandedIds`; si llegan los dos, gana `expandedIds`.
   * @deprecated Usar `expandedIds`.
   */
  expanded?: Id[] | undefined;
  /**
   * Nombre anterior de `defaultExpandedIds`; si llegan los dos, gana `defaultExpandedIds`.
   * @deprecated Usar `defaultExpandedIds`.
   */
  defaultExpanded?: Id[] | undefined;
  /**
   * Nombre anterior de `onExpandedIdsChange`; si llegan los dos, solo se llama a `onExpandedIdsChange`.
   * @deprecated Usar `onExpandedIdsChange`.
   */
  onExpandedChange?: ((expanded: Id[]) => void) | undefined;
  /**
   * Pide los hijos de un nodo diferido: se dispara al expandir un nodo con `hasChildren`, sin `children` y que
   * no esté `loading`. No se repite para un nodo ya cargado (para seguir cada expansión, `onExpandedIdsChange`).
   * Si la carga falla, el consumidor tiene que volver a poner `loading: false` (sin `children`) para que el
   * nodo pueda reintentar al expandirse de nuevo.
   */
  onExpand?: (node: KapiTreeNode<T, Id>) => void;
  /** Controlado: ids seleccionados (mismo nombre que en `KapiTable`). Sin `multiple` hay a lo sumo uno. */
  selectedIds?: Id[] | undefined;
  /** Seleccionados al inicio cuando no es controlado. */
  defaultSelectedIds?: Id[] | undefined;
  /** Nueva selección (controlado o no) y el nodo que la cambió. */
  onSelectedIdsChange?: ((selectedIds: Id[], node: KapiTreeNode<T, Id>) => void) | undefined;
  /**
   * Nombre anterior de `selectedIds`; si llegan los dos, gana `selectedIds`.
   * @deprecated Usar `selectedIds`.
   */
  selected?: Id[] | undefined;
  /**
   * Nombre anterior de `defaultSelectedIds`; si llegan los dos, gana `defaultSelectedIds`.
   * @deprecated Usar `defaultSelectedIds`.
   */
  defaultSelected?: Id[] | undefined;
  /**
   * Nombre anterior de `onSelectedIdsChange`; si llegan los dos, solo se llama a `onSelectedIdsChange`.
   * @deprecated Usar `onSelectedIdsChange`.
   */
  onSelectedChange?: ((selected: Id[], node: KapiTreeNode<T, Id>) => void) | undefined;
  /** Varios seleccionados a la vez (`aria-multiselectable`): Espacio/Enter/clic alternan. */
  multiple?: boolean;
  /**
   * Contenido rico del nodo (ícono, contador…). El nombre accesible sale de lo que renderiza. Si incluye
   * controles (un botón, un enlace), Enter/Espacio y el type-ahead sobre ellos no los toma el árbol: se activan
   * de forma nativa. Las flechas, Inicio/Fin y `*` siguen siendo del árbol (mueven el foco entre nodos), así que
   * un control que las necesite (un input con cursor, un slider) debe frenar su propagación con `stopPropagation`.
   * Un clic en ellos sí llega a la fila (que selecciona): usa `stopPropagation` para evitarlo.
   */
  renderLabel?: (node: KapiTreeNode<T, Id>) => ReactNode;
  /** Textos fijos (clave `tree`). */
  labels?: KapiLabelsOverride<KapiTreeLabels> | undefined;
  /** Ref al `<ul role="tree">`. */
  ref?: Ref<HTMLUListElement>;
};

/** Ventana para acumular teclas del type-ahead, en ms. */
const TYPEAHEAD_MS = 500;

/** Tecla imprimible para el type-ahead: un solo carácter visible (sin espacio). */
const isTypeaheadKey = (key: string): boolean => key.length === 1 && key.trim() !== "";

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
  expanded: legacyExpanded,
  defaultExpanded: legacyDefaultExpanded,
  onExpandedChange: legacyOnExpandedChange,
  onExpand,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  selected: legacySelected,
  defaultSelected: legacyDefaultSelected,
  onSelectedChange: legacyOnSelectedChange,
  multiple = false,
  renderLabel,
  labels,
  className,
  onKeyDown,
  onFocus,
  ...rest
}: KapiTreeProps<T, Id>) {
  // La lógica pura trabaja con ids `string`; los nodos que recorre son los de `nodes`, así que volver a
  // `Node`/`Id` en el borde (callbacks y estado) es seguro.
  type Node = KapiTreeNode<T, Id>;
  const tx = useLabels("tree", DEFAULT_TREE_LABELS, labels);
  const uid = useId();
  // Nombres viejos (`expanded`, `selected`…): alias deprecados; si llegan los dos, gana el nuevo.
  const [expanded, commitExpanded] = useControllableState<Id[]>(
    expandedIds ?? legacyExpanded,
    () => defaultExpandedIds ?? legacyDefaultExpanded ?? [],
    onExpandedIdsChange ?? legacyOnExpandedChange
  );
  const [selected, commitSelected] = useControllableState<Id[]>(
    selectedIds ?? legacySelected,
    () => defaultSelectedIds ?? legacyDefaultSelected ?? []
  );
  const onSelectionChange = onSelectedIdsChange ?? legacyOnSelectedChange;
  const [focusId, setFocusId] = useState<string | null>(null);
  const items = useRef(new Map<string, HTMLLIElement>());
  const typeahead = useTypeahead(TYPEAHEAD_MS);

  const visible = useMemo(() => flattenVisible(nodes, expanded), [nodes, expanded]);
  const tabStop = resolveTabStop(nodes, visible, focusId, selected);
  // Índice visible de cada nodo: los ids del DOM salen de acá (un `node.id` con espacios rompería
  // `aria-labelledby`/`aria-describedby`, que son listas separadas por espacios).
  const byId = useMemo(
    () => new Map(visible.map((v, index) => [v.node.id, { ...v, node: v.node as Node, index }])),
    [visible]
  );

  /** Aplica los expandidos y pide los hijos de los nodos abiertos que todavía no los tienen. */
  const setExpanded = (next: Id[], opened: Node[]) => {
    commitExpanded(next);
    opened.filter(needsChildren).forEach((n) => onExpand?.(n));
  };

  const canToggle = (node: Node) => !node.disabled && isExpandable(node);
  const expandNode = (node: Node) => {
    if (!canToggle(node) || expanded.includes(node.id)) return;
    setExpanded([...expanded, node.id], [node]);
  };
  const collapseNode = (node: Node) => {
    if (!canToggle(node) || !expanded.includes(node.id)) return;
    setExpanded(
      expanded.filter((id) => id !== node.id),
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
    onSelectionChange?.(next, node);
  };

  const focusNode = (id: string) => {
    setFocusId(id);
    items.current.get(id)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const current = tabStop;
    if (current === null) return;
    // Enter/Espacio y el type-ahead sólo sobre el treeitem: dentro de un control de `renderLabel` actúan nativos.
    const onItem = (event.target as HTMLElement).getAttribute("role") === "treeitem";
    const activates = event.key === "Enter" || event.key === " ";
    if (!onItem && (activates || isTypeaheadKey(event.key))) return;
    if (TREE_KEYS.has(event.key)) {
      event.preventDefault();
      const action = treeKeyAction({ key: event.key, nodes, visible, focusId: current, expanded });
      if (!action) return;
      switch (action.type) {
        case "focus":
          focusNode(action.id);
          break;
        case "select": {
          const node = byId.get(action.id)?.node;
          if (node) select(node);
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
          const ids = (action.ids as Id[]).filter((id) => !expanded.includes(id));
          const opened = ids.flatMap((id) => byId.get(id)?.node ?? []);
          setExpanded([...expanded, ...ids], opened);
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
    const id = (event.target as HTMLElement).dataset.treeId;
    if (id !== undefined) setFocusId(id);
  };

  const renderNodes = (list: Node[]): ReactNode =>
    list.map((node) => {
      const info = byId.get(node.id);
      if (!info) return null;
      const expandable = isExpandable(node);
      const isOpen = expandable && expanded.includes(node.id);
      const isSelected = selected.includes(node.id);
      const loading = expandable && node.loading === true;
      const labelId = `${uid}-l-${info.index}`;
      const loadingId = `${uid}-w-${info.index}`;
      return (
        <li
          key={node.id}
          ref={(el) => {
            if (el) items.current.set(node.id, el);
            else items.current.delete(node.id);
          }}
          role="treeitem"
          data-tree-id={node.id}
          className={joinClasses(
            "kapi-tree__item",
            isSelected && "kapi-tree__item--selected",
            isOpen && "kapi-tree__item--open"
          )}
          aria-labelledby={labelId}
          aria-describedby={loading ? loadingId : undefined}
          aria-level={info.level}
          aria-setsize={info.setSize}
          aria-posinset={info.posInSet}
          aria-expanded={expandable ? isOpen : undefined}
          aria-selected={isSelected}
          aria-disabled={node.disabled || undefined}
          aria-busy={loading || undefined}
          tabIndex={tabStop === node.id ? 0 : -1}
        >
          <div
            className="kapi-tree__row"
            style={{ "--kapi-tree-level": info.level } as CSSProperties}
            onClick={() => select(node)}
          >
            {expandable ? (
              <span
                className="kapi-tree__toggle"
                aria-hidden="true"
                onClick={(event: MouseEvent) => {
                  event.stopPropagation();
                  toggleNode(node);
                }}
              >
                <ChevronRight className="kapi-tree__chevron" size={16} strokeWidth={2.2} />
              </span>
            ) : (
              <span className="kapi-tree__toggle kapi-tree__toggle--leaf" aria-hidden="true" />
            )}
            <span id={labelId} className="kapi-tree__label">
              {renderLabel ? renderLabel(node) : node.label}
            </span>
            {loading && (
              <>
                <span className="kapi-tree__spinner kapi-spinner kapi-spinner--sm" aria-hidden="true" />
                <span id={loadingId} className="kapi-tree__sr">
                  {tx.loading}
                </span>
              </>
            )}
          </div>
          {isOpen && node.children?.length ? (
            <ul role="group" className="kapi-tree__group">
              {renderNodes(node.children)}
            </ul>
          ) : null}
        </li>
      );
    });

  return (
    <ul
      {...rest}
      role="tree"
      aria-multiselectable={multiple || undefined}
      className={joinClasses("kapi-tree", className)}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
    >
      {renderNodes(nodes)}
    </ul>
  );
}
