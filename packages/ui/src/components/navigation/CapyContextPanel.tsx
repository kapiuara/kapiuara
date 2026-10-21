import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from "react";
import { ChevronsLeft, ChevronsRight, ExternalLink } from "lucide-react";
import {
  DEFAULT_CTXPANEL_MAX_WIDTH,
  DEFAULT_CTXPANEL_MIN_WIDTH,
  DEFAULT_CTXPANEL_WIDTH,
  canCollapse,
  clampCtxPanelWidth,
  ctxPanelClasses,
  ctxPanelWidthFromDrag,
  resolveCollapsed,
  stepCtxPanelWidth
} from "./contextPanelLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import "./navigation.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import { DEFAULT_LINK_LABELS, type CapyLinkLabels } from "../locale/linkLabels";
import { joinClasses, type CapyRootProps } from "../rootProps";

export type CapyContextPanelItem = {
  id: string;
  label: ReactNode;
  /** Segunda línea (si hay `detail` o `initials`, el ítem se dibuja como "reciente"). */
  detail?: ReactNode;
  /** Iniciales de un avatar a la izquierda. */
  initials?: string;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. */
  icon?: ReactNode;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onSelect?: (id: string) => void;
  /** Si se pasa (y el ítem no es "reciente"), se dibuja un enlace real `<a>` en vez de un botón. */
  href?: string;
  /** Destino en otro sistema: agrega el ícono ↗ a la derecha (sólo con `href`). */
  external?: boolean;
  /** Abrir el enlace en una pestaña nueva (sólo con `href`). */
  newTab?: boolean;
};

export type CapyContextPanelSection = {
  id: string;
  /** Etiqueta de sección (mayúsculas chicas). */
  label?: ReactNode;
  items: CapyContextPanelItem[];
};

export type CapyContextPanelSearch = {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  "aria-label"?: string;
};

export type CapyContextSectionsProps = {
  /** Secciones con sus ítems, en orden; cada una con etiqueta opcional. */
  sections: CapyContextPanelSection[];
  /** Buscador opcional sobre las secciones. */
  search?: CapyContextPanelSearch;
  /** Texto de ayuda al pie. */
  hint?: ReactNode;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: Partial<CapyLinkLabels>;
};

/** `className`/`style`/`id` van al `<aside>` (plegado o no); el ancho redimensionado gana sobre `style`. */
export type CapyContextPanelProps = CapyContextSectionsProps &
  CapyRootProps & {
    /** Título de la cabecera del panel. */
    title: ReactNode;
    /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
    actions?: ReactNode;
    /**
     * Se llama al plegar el panel.
     * @deprecated Usá `onToggle`. Se sigue llamando al plegar, por compatibilidad.
     */
    onCollapse?: () => void;
    /** Estado controlado. Si se omite, el panel maneja el suyo. */
    collapsed?: boolean;
    /** Estado inicial plegado (no controlado). Por defecto `false`. */
    defaultCollapsed?: boolean;
    /** Se llama al plegar (`true`) o desplegar (`false`). */
    onToggle?: (collapsed: boolean) => void;
    /** `aria-label` del botón de plegar; gana sobre `labels.collapse`. */
    collapseLabel?: string;
    /** `aria-label` del botón de reabrir cuando está plegado. */
    expandLabel?: string;
    /**
     * Textos fijos (redimensionar, plegar/desplegar, nombre del panel; `newTab` sale de la clave
     * compartida `link`). `collapseLabel`, `expandLabel` y `aria-label` ganan sobre ellos.
     */
    labels?: Partial<CapyContextPanelLabels & CapyLinkLabels>;
    /** Lado del contenido donde se ubica el panel. Por defecto "left". */
    side?: "left" | "right";
    /** Permite cambiar el ancho arrastrando el borde interno (sólo desplegado). Por defecto `false`. */
    resizable?: boolean;
    /** Ancho mínimo en px al redimensionar. Por defecto 200. */
    minWidth?: number;
    /** Ancho máximo en px al redimensionar. Por defecto 420. */
    maxWidth?: number;
    /** Nombre accesible del `<aside>`; gana sobre el nombre de `labels`. */
    "aria-label"?: string;
  };

const ItemView = ({ item, newTabLabel }: { item: CapyContextPanelItem; newTabLabel: string }) => {
  const rich = item.detail !== undefined || item.initials !== undefined;
  const select = () => item.onSelect?.(item.id);

  if (rich) {
    return (
      <button
        type="button"
        className={`capy-ctxrec${item.active ? " capy-ctxrec--on" : ""}`}
        aria-current={item.active ? "page" : undefined}
        disabled={item.disabled}
        onClick={select}
      >
        {item.initials !== undefined && (
          <span className="capy-ctxrec__av capy-ctxrec__av--tone">{item.initials}</span>
        )}
        <span className="capy-ctxrec__txt">
          <span className="capy-ctxrec__name">{item.label}</span>
          {item.detail !== undefined && <span className="capy-ctxrec__sub">{item.detail}</span>}
        </span>
        {item.trailing}
      </button>
    );
  }

  if (item.href !== undefined) {
    return (
      <a
        className={`capy-ctxitem capy-ctxitem--link${item.active ? " capy-ctxitem--on" : ""}`}
        href={item.disabled ? undefined : item.href}
        rel="noopener noreferrer"
        target={item.newTab ? "_blank" : undefined}
        aria-current={item.active ? "page" : undefined}
        aria-disabled={item.disabled || undefined}
      >
        <span className="capy-ctxitem__main">
          {item.icon}
          {item.label}
        </span>
        {item.trailing}
        {item.external && <ExternalLink className="capy-ctxitem__ext" size={14} aria-hidden="true" />}
        {item.newTab && <span className="capy-ctxitem__sr">{newTabLabel}</span>}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={`capy-ctxitem${item.active ? " capy-ctxitem--on" : ""}`}
      aria-current={item.active ? "page" : undefined}
      disabled={item.disabled}
      onClick={select}
    >
      <span className="capy-ctxitem__main">
        {item.icon}
        {item.label}
      </span>
      {item.trailing}
    </button>
  );
};

/** Cuerpo del panel (buscador + secciones + hint). Usalo dentro de `CapyContextSlot` o de `CapyContextPanel`. */
export const CapyContextSections = ({ sections, search, hint, labels }: CapyContextSectionsProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  return (
    <>
      {search && (
        <input
          type="search"
          className="capy-ctxsearch capy-ctxsearch--input"
          placeholder={search.placeholder}
          value={search.value}
          aria-label={search["aria-label"] ?? search.placeholder}
          onChange={(e) => search.onChange?.(e.target.value)}
        />
      )}
      {sections.map((section, idx) => (
        <div key={section.id} className="capy-ctxsection">
          {idx > 0 && <div className="capy-ctxdivider" />}
          {section.label && <div className="capy-ct">{section.label}</div>}
          <CtxSlidingList active={section.items.find((i) => i.active === true)?.id ?? null}>
            {section.items.map((item) => (
              <ItemView key={item.id} item={item} newTabLabel={link.newTab} />
            ))}
          </CtxSlidingList>
        </div>
      ))}
      {hint && <div className="capy-hint">{hint}</div>}
    </>
  );
};

export type CapyContextPanelLabels = {
  resize: string;
  /** Botón de plegar (sin `collapseLabel`). */
  collapse: string;
  /** Botón de reabrir (sin `expandLabel`). */
  expand: string;
  /** Nombre del `<aside>` (sin `aria-label`). */
  region: string;
};

export const DEFAULT_CONTEXT_PANEL_LABELS: CapyContextPanelLabels = {
  resize: "Redimensionar panel",
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel contextual"
};

/** Panel de contexto genérico: todo el contenido llega por props (nada atado a un módulo). */
export const CapyContextPanel = ({
  title,
  actions,
  onCollapse,
  collapsed,
  defaultCollapsed,
  onToggle,
  collapseLabel: collapseLabelProp,
  expandLabel: expandLabelProp,
  side = "left",
  resizable = false,
  minWidth = DEFAULT_CTXPANEL_MIN_WIDTH,
  maxWidth = DEFAULT_CTXPANEL_MAX_WIDTH,
  "aria-label": ariaLabelProp,
  labels,
  className,
  style,
  id,
  ...body
}: CapyContextPanelProps) => {
  const tx = useLabels("contextPanel", DEFAULT_CONTEXT_PANEL_LABELS, labels);
  const collapseLabel = collapseLabelProp ?? tx.collapse;
  const expandLabel = expandLabelProp ?? tx.expand;
  const ariaLabel = ariaLabelProp ?? tx.region;
  const [inner, setInner] = useState(defaultCollapsed ?? false);
  // null = untouched: the base CSS width applies.
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const isCollapsed = resolveCollapsed(collapsed, inner);
  // The toggle button is replaced when the panel folds/unfolds: move focus to its counterpart.
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Pedido de foco del último toggle del usuario (`next` = estado pedido). Siempre provoca un render: en el
  // layout effect siguiente se enfoca el botón nuevo sólo si el estado cambió de verdad (un padre controlado
  // puede rechazarlo) y el pedido se descarta igual, así un cambio programático posterior no roba el foco.
  const [refocusToggle, setRefocusToggle] = useState<{ next: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!refocusToggle) return;
    if (isCollapsed === refocusToggle.next) toggleRef.current?.focus();
    setRefocusToggle(null);
  }, [refocusToggle, isCollapsed]);

  const toggle = (next: boolean) => {
    setRefocusToggle({ next });
    if (collapsed === undefined) setInner(next);
    onToggle?.(next);
    if (next) onCollapse?.();
  };

  // Plegar apunta hacia el borde donde vive el panel; desplegar, hacia el interior.
  const FoldIcon = side === "right" ? ChevronsRight : ChevronsLeft;
  const UnfoldIcon = side === "right" ? ChevronsLeft : ChevronsRight;

  const currentWidth = () => liveWidth ?? asideRef.current?.offsetWidth ?? DEFAULT_CTXPANEL_WIDTH;
  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = { startX: e.clientX, startWidth: currentWidth() };
    e.currentTarget.setPointerCapture(e.pointerId);
    setResizing(true);
    e.preventDefault();
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setLiveWidth(ctxPanelWidthFromDrag(side, drag.startWidth, drag.startX, e.clientX, minWidth, maxWidth));
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setResizing(false);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const next = stepCtxPanelWidth(side, currentWidth(), e.key, minWidth, maxWidth);
    if (next === null) return;
    e.preventDefault();
    setLiveWidth(next);
  };

  if (isCollapsed) {
    return (
      <aside
        id={id}
        className={joinClasses(ctxPanelClasses({ side, collapsed: true }), className)}
        style={style}
        aria-label={ariaLabel}
      >
        <button
          ref={toggleRef}
          type="button"
          className="capy-paneltoggle"
          onClick={() => toggle(false)}
          aria-label={expandLabel}
        >
          <UnfoldIcon size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      ref={asideRef}
      id={id}
      className={joinClasses(ctxPanelClasses({ side, resizing }), className)}
      aria-label={ariaLabel}
      data-resizable={resizable || undefined}
      style={resizable && liveWidth !== null ? { ...style, width: liveWidth } : style}
    >
      {resizable && (
        <div
          className="capy-ctxpanel__resize"
          role="separator"
          aria-orientation="vertical"
          aria-label={tx.resize}
          aria-valuemin={minWidth}
          aria-valuemax={maxWidth}
          aria-valuenow={clampCtxPanelWidth(liveWidth ?? DEFAULT_CTXPANEL_WIDTH, minWidth, maxWidth)}
          tabIndex={0}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onKeyDown={onHandleKey}
        />
      )}
      <div className="capy-ctxpanel__head">
        <span>{title}</span>
        <div className="capy-ctxpanel__actions">
          {actions}
          {canCollapse({ collapsed, defaultCollapsed, onToggle, onCollapse }) && (
            <button
              ref={toggleRef}
              type="button"
              className="capy-paneltoggle"
              onClick={() => toggle(true)}
              aria-label={collapseLabel}
            >
              <FoldIcon size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <CapyContextSections {...body} labels={labels} />
    </aside>
  );
};
