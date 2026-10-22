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
import { activeIdIn } from "./activeItemLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import "./navigation.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import { DEFAULT_LINK_LABELS, type CapyLinkLabels } from "../locale/linkLabels";
import { CapyNavBadge } from "./CapyNavBadge";
import { MiniNavItem } from "./MiniNavItem";
import { CapyPanelMiniContext, useCapyPanelMini } from "./panelMini";
import type { CapyPanelCollapsedMode } from "./panelMiniLogic";
import { NAV_BADGE_PANEL_MAX, type CapyNavBadgeValue } from "./navBadgeLogic";
import type { CapyBadgeVariant } from "../display/CapyBadge";
import { joinClasses, type CapyRootProps } from "../rootProps";
import type { CapyLabelsOverride } from "../labelsLogic";

/** Ítem de una sección del panel. `Id` acota los ids (p. ej. una unión de literales). */
export type CapyContextPanelItem<Id extends string = string> = {
  id: Id;
  label: ReactNode;
  /** Segunda línea (si hay `detail` o `initials`, el ítem se dibuja como "reciente"). */
  detail?: ReactNode;
  /** Iniciales de un avatar a la izquierda. */
  initials?: string;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. */
  icon?: ReactNode;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: CapyNavBadgeValue | undefined;
  /** Color del aviso, como `CapyBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: CapyBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** No se puede elegir (botón deshabilitado o enlace `aria-disabled`). */
  disabled?: boolean;
  /** Si se pasa (y el ítem no es "reciente"), se dibuja un enlace real `<a>` en vez de un botón. */
  href?: string;
  /** Destino en otro sistema: agrega el ícono ↗ a la derecha (sólo con `href`). */
  external?: boolean;
  /** Abrir el enlace en una pestaña nueva (sólo con `href`). */
  newTab?: boolean;
};

export type CapyContextPanelSection<Id extends string = string> = {
  id: string;
  /** Etiqueta de sección (mayúsculas chicas). */
  label?: ReactNode;
  /** Ítems de la sección, en orden. */
  items: CapyContextPanelItem<Id>[];
};

export type CapyContextPanelSearch = {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  "aria-label"?: string;
};

/** `Id` (el de los ítems) se infiere de `sections`. */
export type CapyContextSectionsProps<Id extends string = string> = {
  /** Secciones con sus ítems, en orden; cada una con etiqueta opcional. */
  sections: CapyContextPanelSection<Id>[];
  /**
   * Id del ítem activo (`aria-current="page"`); lo decide la app, normalmente desde el router. Es uno solo
   * para todo el panel: marca la página actual, no una selección por sección.
   */
  activeId?: Id;
  /** Se llama con el `id` del ítem clickeado (no aplica a los enlaces con `href`). */
  onSelect?: (id: Id) => void;
  /** Buscador opcional sobre las secciones. */
  search?: CapyContextPanelSearch;
  /** Texto de ayuda al pie. */
  hint?: ReactNode;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: CapyLabelsOverride<CapyLinkLabels> | undefined;
};

/** `className`/`style`/`id` van al `<aside>` (plegado o no); el ancho redimensionado gana sobre `style`. */
export type CapyContextPanelProps<Id extends string = string> = CapyContextSectionsProps<Id> &
  CapyRootProps & {
    /** Título de la cabecera del panel. */
    title: ReactNode;
    /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
    actions?: ReactNode;
    /** Estado controlado. Si se omite, el panel maneja el suyo. */
    collapsed?: boolean;
    /** Estado inicial plegado (no controlado). Por defecto `false`. */
    defaultCollapsed?: boolean;
    /** Se llama al plegar (`true`) o desplegar (`false`) con el estado pedido. */
    onCollapsedChange?: (collapsed: boolean) => void;
    /** `aria-label` del botón de plegar; gana sobre `labels.collapse`. */
    collapseLabel?: string;
    /** `aria-label` del botón de reabrir cuando está plegado. */
    expandLabel?: string;
    /**
     * Textos fijos (redimensionar, plegar/desplegar, nombre del panel; `newTab` sale de la clave
     * compartida `link`). `collapseLabel`, `expandLabel` y `aria-label` ganan sobre ellos.
     */
    labels?: CapyLabelsOverride<CapyContextPanelLabels & CapyLinkLabels> | undefined;
    /** Lado del contenido donde se ubica el panel. Por defecto "left". */
    side?: "left" | "right";
    /** Permite cambiar el ancho arrastrando el borde interno (sólo desplegado). Por defecto `false`. */
    resizable?: boolean;
    /** Ancho mínimo en px al redimensionar. Por defecto 200. */
    minWidth?: number;
    /** Ancho máximo en px al redimensionar. Por defecto 420. */
    maxWidth?: number;
    /**
     * Cómo queda plegado: `hidden` (default) deja sólo el botón de desplegar; `mini` suma debajo los ítems como
     * íconos con tooltip y avisos.
     */
    collapsedMode?: CapyPanelCollapsedMode | undefined;
    /** Nombre accesible del `<aside>`; gana sobre el nombre de `labels`. */
    "aria-label"?: string;
  };

type ItemViewProps<Id extends string> = {
  item: CapyContextPanelItem<Id>;
  active: boolean;
  onSelect: ((id: Id) => void) | undefined;
  newTabLabel: string;
};

const ItemView = <Id extends string>({ item, active, onSelect, newTabLabel }: ItemViewProps<Id>) => {
  const { mini } = useCapyPanelMini();
  const rich = item.detail !== undefined || item.initials !== undefined;
  const select = () => onSelect?.(item.id);

  if (mini)
    return (
      <MiniNavItem
        label={item.label}
        icon={item.icon}
        initials={item.initials}
        active={active}
        badge={item.badge}
        badgeTone={item.badgeTone}
        badgeLabel={item.badgeLabel}
        disabled={item.disabled}
        // Igual que desplegado: un enlace (`href`) navega solo y no llama a `onSelect`.
        {...(!rich && item.href !== undefined
          ? { href: item.href, newTab: item.newTab, newTabLabel }
          : { onClick: select })}
      />
    );

  if (rich) {
    return (
      <button
        type="button"
        className={`capy-ctxrec${active ? " capy-ctxrec--on" : ""}`}
        aria-current={active ? "page" : undefined}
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
        <CapyNavBadge
          value={item.badge}
          tone={item.badgeTone}
          label={item.badgeLabel}
          max={NAV_BADGE_PANEL_MAX}
        />
        {item.trailing}
      </button>
    );
  }

  if (item.href !== undefined) {
    return (
      <a
        className={`capy-ctxitem capy-ctxitem--link${active ? " capy-ctxitem--on" : ""}`}
        href={item.disabled ? undefined : item.href}
        rel="noopener noreferrer"
        target={item.newTab ? "_blank" : undefined}
        aria-current={active ? "page" : undefined}
        aria-disabled={item.disabled || undefined}
      >
        <span className="capy-ctxitem__main">
          {item.icon}
          {item.label}
        </span>
        <CapyNavBadge
          value={item.badge}
          tone={item.badgeTone}
          label={item.badgeLabel}
          max={NAV_BADGE_PANEL_MAX}
        />
        {item.trailing}
        {item.external && <ExternalLink className="capy-ctxitem__ext" size={14} aria-hidden="true" />}
        {item.newTab && <span className="capy-ctxitem__sr">{newTabLabel}</span>}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={`capy-ctxitem${active ? " capy-ctxitem--on" : ""}`}
      aria-current={active ? "page" : undefined}
      disabled={item.disabled}
      onClick={select}
    >
      <span className="capy-ctxitem__main">
        {item.icon}
        {item.label}
      </span>
      <CapyNavBadge
        value={item.badge}
        tone={item.badgeTone}
        label={item.badgeLabel}
        max={NAV_BADGE_PANEL_MAX}
      />
      {item.trailing}
    </button>
  );
};

/** Cuerpo del panel (buscador + secciones + hint). Usalo dentro de `CapyContextSlot` o de `CapyContextPanel`. */
export const CapyContextSections = <Id extends string = string>({
  sections,
  activeId,
  onSelect,
  search,
  hint,
  labels
}: CapyContextSectionsProps<Id>) => {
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
          <CtxSlidingList active={activeIdIn(section.items, activeId)}>
            {section.items.map((item) => (
              <ItemView
                key={item.id}
                item={item}
                active={item.id === activeId}
                onSelect={onSelect}
                newTabLabel={link.newTab}
              />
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
export const CapyContextPanel = <Id extends string = string>({
  title,
  actions,
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  collapseLabel: collapseLabelProp,
  expandLabel: expandLabelProp,
  side = "left",
  collapsedMode = "hidden",
  resizable = false,
  minWidth = DEFAULT_CTXPANEL_MIN_WIDTH,
  maxWidth = DEFAULT_CTXPANEL_MAX_WIDTH,
  "aria-label": ariaLabelProp,
  labels,
  className,
  style,
  id,
  ...body
}: CapyContextPanelProps<Id>) => {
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
    onCollapsedChange?.(next);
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
    const mini = collapsedMode === "mini";
    return (
      <aside
        id={id}
        className={joinClasses(
          ctxPanelClasses({ side, collapsed: true }),
          mini && "is-mini capy-navmini",
          className
        )}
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
        {mini && (
          <CapyPanelMiniContext.Provider
            value={{
              mini: true,
              // `toggle(next)` recibe el estado plegado pedido: `false` despliega.
              expand: () => toggle(false),
              tooltipSide: side === "right" ? "left" : "right"
            }}
          >
            <CapyContextSections {...body} labels={labels} />
          </CapyPanelMiniContext.Provider>
        )}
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
          {canCollapse({ collapsed, defaultCollapsed, onCollapsedChange }) && (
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
