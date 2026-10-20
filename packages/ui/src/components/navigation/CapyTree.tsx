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
  resolveTabStop,
  toggleExpandedId,
  toggleSelectedId,
  treeKeyAction,
  type CapyTreeNode
} from "./treeLogic";
import "./navigation.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";

export type CapyTreeLabels = {
  /** Descripción de un nodo mientras carga sus hijos. */
  loading: string;
};

export const DEFAULT_TREE_LABELS: CapyTreeLabels = { loading: "Cargando…" };

/** Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ul role="tree">`. */
export type CapyTreeProps = Omit<
  HTMLAttributes<HTMLUListElement>,
  "children" | "onSelect" | "defaultValue" | "onChange"
> & {
  nodes: CapyTreeNode[];
  /** Controlado: ids expandidos. */
  expanded?: string[];
  /** Expandidos al inicio cuando no es controlado. */
  defaultExpanded?: string[];
  /** Nueva lista de expandidos (controlado o no). */
  onExpandedChange?: (expanded: string[]) => void;
  /** Se dispara al expandir un nodo: el lugar para cargar hijos diferidos (`hasChildren` + `loading`). */
  onExpand?: (node: CapyTreeNode) => void;
  /** Controlado: ids seleccionados. */
  selected?: string[];
  /** Seleccionados al inicio cuando no es controlado. */
  defaultSelected?: string[];
  /** Nueva selección y el nodo que la cambió. */
  onSelect?: (selected: string[], node: CapyTreeNode) => void;
  /** Varios seleccionados a la vez (`aria-multiselectable`): Espacio/Enter/clic alternan. */
  multiple?: boolean;
  /** Contenido rico del nodo (ícono, contador…). El nombre accesible sale de lo que renderiza. */
  renderLabel?: (node: CapyTreeNode) => ReactNode;
  /** Textos fijos (clave `tree`). */
  labels?: Partial<CapyTreeLabels>;
  ref?: Ref<HTMLUListElement>;
};

/** Ventana para acumular teclas del type-ahead, en ms. */
const TYPEAHEAD_MS = 500;

/**
 * Árbol (WAI-ARIA APG, Tree View): `tree` / `treeitem` / `group` con nivel, posición y tabindex itinerante.
 * Flechas recorren y abren/cierran, Home/End, Enter/Espacio seleccionan, `*` expande los hermanos y escribir
 * salta al nodo que empieza con ese texto. Los hijos diferidos se piden en `onExpand`.
 */
export function CapyTree({
  nodes,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  onExpand,
  selected: selectedProp,
  defaultSelected = [],
  onSelect,
  multiple = false,
  renderLabel,
  labels,
  className,
  onKeyDown,
  onFocus,
  ...rest
}: CapyTreeProps) {
  const tx = useLabels("tree", DEFAULT_TREE_LABELS, labels);
  const uid = useId();
  const [expandedInternal, setExpandedInternal] = useState<string[]>(defaultExpanded);
  const [selectedInternal, setSelectedInternal] = useState<string[]>(defaultSelected);
  const [focusId, setFocusId] = useState<string | null>(null);
  const items = useRef(new Map<string, HTMLLIElement>());
  const typeahead = useRef<{ text: string; timer?: ReturnType<typeof setTimeout> }>({ text: "" });

  const expanded = expandedProp ?? expandedInternal;
  const selected = selectedProp ?? selectedInternal;
  const visible = useMemo(() => flattenVisible(nodes, expanded), [nodes, expanded]);
  const tabStop = resolveTabStop(nodes, visible, focusId, selected);
  const byId = useMemo(() => new Map(visible.map((v) => [v.node.id, v])), [visible]);

  const setExpanded = (next: string[], opened: CapyTreeNode[]) => {
    if (expandedProp === undefined) setExpandedInternal(next);
    onExpandedChange?.(next);
    opened.forEach((n) => onExpand?.(n));
  };

  const toggleNode = (node: CapyTreeNode) => {
    if (node.disabled || !isExpandable(node)) return;
    const opening = !expanded.includes(node.id);
    setExpanded(toggleExpandedId(expanded, node.id), opening ? [node] : []);
  };

  const select = (node: CapyTreeNode) => {
    if (node.disabled) return;
    const next = toggleSelectedId(selected, node.id, multiple);
    if (selectedProp === undefined) setSelectedInternal(next);
    onSelect?.(next, node);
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
    const action = treeKeyAction({ key: event.key, nodes, visible, focusId: current, expanded });
    if (action) {
      event.preventDefault();
      if (action.type === "focus") focusNode(action.id);
      else if (action.type === "select") select(byId.get(action.id)!.node);
      else if (action.type === "expandMany") {
        const opened = action.ids.map((id) => byId.get(id)?.node).filter((n): n is CapyTreeNode => !!n);
        setExpanded([...expanded, ...action.ids], opened);
      } else toggleNode(byId.get(action.id)!.node);
      return;
    }
    if (event.key.length !== 1 || event.key === " ") return;
    const buffer = typeahead.current;
    clearTimeout(buffer.timer);
    buffer.text += event.key;
    buffer.timer = setTimeout(() => (buffer.text = ""), TYPEAHEAD_MS);
    const from = visible.findIndex((v) => v.node.id === current);
    const match = matchTypeahead(visible, from, buffer.text);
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

  const renderNodes = (list: CapyTreeNode[]): ReactNode =>
    list.map((node) => {
      const info = byId.get(node.id);
      if (!info) return null;
      const expandable = isExpandable(node);
      const isOpen = expandable && expanded.includes(node.id);
      const isSelected = selected.includes(node.id);
      const loading = expandable && node.loading === true;
      const labelId = `${uid}-l-${node.id}`;
      const loadingId = `${uid}-w-${node.id}`;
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
            "capy-tree__item",
            isSelected && "capy-tree__item--selected",
            isOpen && "capy-tree__item--open"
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
            className="capy-tree__row"
            style={{ "--capy-tree-level": info.level } as CSSProperties}
            onClick={() => select(node)}
          >
            {expandable ? (
              <span
                className="capy-tree__toggle"
                aria-hidden="true"
                onClick={(event: MouseEvent) => {
                  event.stopPropagation();
                  toggleNode(node);
                }}
              >
                <ChevronRight className="capy-tree__chevron" size={16} strokeWidth={2.2} />
              </span>
            ) : (
              <span className="capy-tree__toggle capy-tree__toggle--leaf" aria-hidden="true" />
            )}
            <span id={labelId} className="capy-tree__label">
              {renderLabel ? renderLabel(node) : node.label}
            </span>
            {loading && (
              <>
                <span className="capy-tree__spinner capy-spinner capy-spinner--sm" aria-hidden="true" />
                <span id={loadingId} className="capy-tree__sr">
                  {tx.loading}
                </span>
              </>
            )}
          </div>
          {isOpen && node.children?.length ? (
            <ul role="group" className="capy-tree__group">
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
      className={joinClasses("capy-tree", className)}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
    >
      {renderNodes(nodes)}
    </ul>
  );
}
