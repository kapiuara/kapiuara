import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from "react";
import { KapiPanelSearch } from "../layout/KapiPanelParts";
import { useControllableState } from "../../hooks/useControllableState";
import { ChevronsLeft, ChevronsRight, ExternalLink } from "lucide-react";
import {
  DEFAULT_CTXPANEL_MAX_WIDTH,
  DEFAULT_CTXPANEL_MIN_WIDTH,
  DEFAULT_CTXPANEL_WIDTH,
  canCollapse,
  clampCtxPanelWidth,
  ctxPanelClasses,
  ctxPanelWidthFromDrag,
  stepCtxPanelWidth
} from "./contextPanelLogic";
import { activeIdIn } from "./activeItemLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { renderNavLink } from "./navLink";
import { renderSlot, type KapiRender } from "../renderSlot";
import "./ctxList.css";
import "./navMini.css";
import "./paneltoggle.css";
import "./KapiContextPanel.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import { KapiNavBadge } from "./KapiNavBadge";
import { MiniNavItem } from "./MiniNavItem";
import { KapiPanelMiniContext, useKapiPanelMini, type KapiPanelMiniState } from "./panelMini";
import type { KapiPanelCollapsedMode } from "./panelMiniLogic";
import { NAV_BADGE_PANEL_MAX, type KapiNavBadgeValue } from "./navBadgeLogic";
import type { KapiTone } from "../tone";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { present } from "../inputs/inputLogic";
import { CONTEXT_PANEL_SLOTS } from "./contextPanelSlots";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { directionOf, physicalSide } from "../../hooks/directionLogic";

/** Ítem de una sección del panel. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiContextPanelItem<Id extends string = string> = {
  id: Id;
  label: ReactNode;
  /** Segunda línea (si hay `detail` o `initials`, el ítem se dibuja como "reciente"). */
  detail?: ReactNode;
  /** Iniciales de un avatar a la izquierda. */
  initials?: string | undefined;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. Con `detail` va en el círculo del avatar; si hay `initials`, ganan ellas. */
  icon?: ReactNode;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** No se puede elegir (botón deshabilitado o enlace `aria-disabled`). */
  disabled?: boolean | undefined;
  /**
   * Si se pasa (y el ítem no es "reciente"), se dibuja un enlace real `<a>` en vez de un botón. Es un enlace
   * NATIVO: navega con carga completa de página. Para navegar dentro de una SPA sin recargar, usa `render`.
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el ítem: el `<Link>` de tu router. Navega sin recargar la página; sirve también
   * en un ítem "reciente" (con `detail`/`initials`) y con el panel plegado en modo `mini`. Las clases se
   * unen, los estilos se funden y los handlers corren los dos (primero el tuyo); la librería no le pone `href`
   * y `href` se ignora. `onSelect(id)` NO se llama: un enlace navega solo (igual que con `href`), así que no hay doble navegación si tu `onSelect` ya navega para los ítems que son botones.
   *
   *   { id: "altas", label: "Altas", render: <Link to="/altas" /> }
   */
  render?: KapiRender | undefined;
  /** Destino en otro sistema: agrega el ícono ↗ a la derecha (sólo con `href` o `render`). */
  external?: boolean | undefined;
  /** Abrir el enlace en una pestaña nueva (sólo con `href` o `render`). */
  newTab?: boolean | undefined;
};

export type KapiContextPanelSection<Id extends string = string> = {
  id: string;
  /** Etiqueta de sección (mayúsculas chicas). */
  label?: ReactNode;
  /** Ítems de la sección, en orden. */
  items: KapiContextPanelItem<Id>[];
};

export type KapiContextPanelSearch = {
  placeholder?: string | undefined;
  value?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  "aria-label"?: string | undefined;
};

/**
 * Partes de `KapiContextPanel` y `KapiContextSections` que acepta `classNames` (`root`, `head`,
 * `actions`, `resize`, `list`, `indicator`, `item`, `itemMain`, `recent`, `recentAvatar`,
 * `recentText`, `recentName`, `recentDetail`).
 */
export type KapiContextPanelClassNames = KapiClassNames<"contextPanel">;

/** `Id` (el de los ítems) se infiere de `sections`. */
export type KapiContextSectionsProps<Id extends string = string> = {
  /** Secciones con sus ítems, en orden; cada una con etiqueta opcional. */
  sections: readonly KapiContextPanelSection<Id>[];
  /**
   * Id del ítem activo (`aria-current="page"`); lo decide la app, normalmente desde el router. Es uno solo
   * para todo el panel: marca la página actual, no una selección por sección.
   */
  activeId?: NoInfer<Id> | undefined;
  /** Se llama con el `id` del ítem clickeado (no aplica a los enlaces: ni con `href` ni con `render`). */
  onSelect?: ((id: Id) => void) | undefined;
  /** Buscador opcional sobre las secciones. */
  search?: KapiContextPanelSearch | undefined;
  /** Texto de ayuda al pie. */
  hint?: ReactNode;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /**
   * Clases por parte del cuerpo (`list`, `indicator`, `item`, `itemMain`, `recent`, `recentAvatar`,
   * `recentText`, `recentName`, `recentDetail`): `classNames={{ item: "mi-item" }}`. Se suman a las
   * propias, sin reemplazarlas. Cada parte además lleva `data-slot="contextPanel-<parte>"`. Con el
   * panel plegado en modo mini los ítems los dibuja `KapiMiniNavItem`, con sus propias partes.
   */
  classNames?: KapiContextPanelClassNames | undefined;
};

/** `className`/`style`/`id` van al `<aside>` (plegado o no); el ancho redimensionado gana sobre `style`. */
export type KapiContextPanelProps<Id extends string = string> = KapiContextSectionsProps<Id> &
  KapiRootProps & {
    /** Título de la cabecera del panel. */
    title: ReactNode;
    /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
    actions?: ReactNode;
    /** Estado controlado. Si se omite, el panel maneja el suyo. */
    collapsed?: boolean | undefined;
    /** Estado inicial plegado (no controlado). Por defecto `false`. */
    defaultCollapsed?: boolean | undefined;
    /** Se llama al plegar (`true`) o desplegar (`false`) con el estado pedido. */
    onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
    /** `aria-label` del botón de plegar; gana sobre `labels.collapse`. */
    collapseLabel?: string | undefined;
    /** `aria-label` del botón de reabrir cuando está plegado. */
    expandLabel?: string | undefined;
    /**
     * Textos fijos (redimensionar, plegar/desplegar, nombre del panel; `newTab` sale de la clave
     * compartida `link`). `collapseLabel`, `expandLabel` y `aria-label` ganan sobre ellos.
     */
    labels?: KapiLabelsOverride<KapiContextPanelLabels & KapiLinkLabels> | undefined;
    /** Lado del contenido donde se ubica el panel. Por defecto "left". */
    side?: "left" | "right" | undefined;
    /** Permite cambiar el ancho arrastrando el borde interno (sólo desplegado). Por defecto `false`. */
    resizable?: boolean | undefined;
    /** Ancho mínimo en px al redimensionar. Por defecto 200. */
    minWidth?: number | undefined;
    /** Ancho máximo en px al redimensionar. Por defecto 420. */
    maxWidth?: number | undefined;
    /**
     * Cómo queda plegado: `mini` (default) suma debajo del botón de desplegar los ítems como íconos (o su
     * inicial) con tooltip y avisos, para que el panel plegado nunca quede vacío; `hidden` deja sólo el botón.
     */
    collapsedMode?: KapiPanelCollapsedMode | undefined;
    /** Nombre accesible del `<aside>`; gana sobre el nombre de `labels`. */
    "aria-label"?: string | undefined;
  };

type ItemViewProps<Id extends string> = {
  item: KapiContextPanelItem<Id>;
  active: boolean;
  onSelect: ((id: Id) => void) | undefined;
  newTabLabel: string;
  classNames: KapiContextPanelClassNames | undefined;
};

const ItemView = <Id extends string>({
  item,
  active,
  onSelect,
  newTabLabel,
  classNames
}: ItemViewProps<Id>) => {
  const { mini } = useKapiPanelMini();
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
        // Igual que desplegado: un enlace (`href` o `render`) navega solo y no llama a `onSelect`.
        {...(item.render !== undefined
          ? { render: item.render, newTab: item.newTab, newTabLabel }
          : !rich && item.href !== undefined
            ? { href: item.href, newTab: item.newTab, newTabLabel }
            : { onClick: select })}
      />
    );

  if (rich) {
    const recent = (
      <>
        {item.initials !== undefined ? (
          <span {...slot(CONTEXT_PANEL_SLOTS, "recentAvatar", classNames, "kapi-ctxrec__av--tone")}>
            {item.initials}
          </span>
        ) : (
          present(item.icon) && (
            <span
              {...slot(CONTEXT_PANEL_SLOTS, "recentAvatar", classNames, "kapi-ctxrec__av--tone")}
              aria-hidden="true"
            >
              {item.icon}
            </span>
          )
        )}
        <span {...slot(CONTEXT_PANEL_SLOTS, "recentText", classNames)}>
          <span {...slot(CONTEXT_PANEL_SLOTS, "recentName", classNames)}>{item.label}</span>
          {item.detail !== undefined && (
            <span {...slot(CONTEXT_PANEL_SLOTS, "recentDetail", classNames)}>{item.detail}</span>
          )}
        </span>
        <KapiNavBadge
          value={item.badge}
          tone={item.badgeTone}
          label={item.badgeLabel}
          max={NAV_BADGE_PANEL_MAX}
        />
        {item.trailing}
      </>
    );
    const recentSlot = slot(CONTEXT_PANEL_SLOTS, "recent", classNames, active && "kapi-ctxrec--on");
    if (item.render !== undefined)
      return renderSlot(
        item.render,
        { ...recentSlot },
        {
          "aria-current": active ? "page" : undefined,
          "aria-disabled": item.disabled || undefined,
          ...(item.disabled ? { onClick: (e: unknown) => (e as Event).preventDefault() } : {}),
          children: recent
        },
        (props) => <a {...props} />
      );
    return (
      <button
        type="button"
        {...recentSlot}
        aria-current={active ? "page" : undefined}
        disabled={item.disabled}
        onClick={select}
      >
        {recent}
      </button>
    );
  }

  if (item.href !== undefined || item.render !== undefined) {
    const link = slot(
      CONTEXT_PANEL_SLOTS,
      "item",
      classNames,
      "kapi-ctxitem--link",
      active && "kapi-ctxitem--on"
    );
    return renderNavLink({
      render: item.render,
      href: item.href,
      newTab: item.newTab,
      disabled: item.disabled,
      active,
      className: link.className ?? "",
      // `data-slot` va aparte de la clase, igual que en el ítem del rail.
      extra: { "data-slot": link["data-slot"] },
      children: (
        <>
          <span {...slot(CONTEXT_PANEL_SLOTS, "itemMain", classNames)}>
            {item.icon}
            {item.label}
          </span>
          <KapiNavBadge
            value={item.badge}
            tone={item.badgeTone}
            label={item.badgeLabel}
            max={NAV_BADGE_PANEL_MAX}
          />
          {item.trailing}
          {item.external && <ExternalLink className="kapi-ctxitem__ext" size={14} aria-hidden="true" />}
          {item.newTab && <span className="kapi-ctxitem__sr">{newTabLabel}</span>}
        </>
      )
    });
  }

  return (
    <button
      type="button"
      {...slot(CONTEXT_PANEL_SLOTS, "item", classNames, active && "kapi-ctxitem--on")}
      aria-current={active ? "page" : undefined}
      disabled={item.disabled}
      onClick={select}
    >
      <span {...slot(CONTEXT_PANEL_SLOTS, "itemMain", classNames)}>
        {item.icon}
        {item.label}
      </span>
      <KapiNavBadge
        value={item.badge}
        tone={item.badgeTone}
        label={item.badgeLabel}
        max={NAV_BADGE_PANEL_MAX}
      />
      {item.trailing}
    </button>
  );
};

/** Cuerpo del panel (buscador + secciones + hint). Usalo dentro de `KapiContextSlot` o de `KapiContextPanel`. */
export const KapiContextSections = <Id extends string = string>({
  sections,
  activeId,
  onSelect,
  search,
  hint,
  labels,
  classNames
}: KapiContextSectionsProps<Id>) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  return (
    <>
      {search && (
        // El marcado lo pone `KapiPanelSearch`, que es la pieza publicada de la familia del panel:
        // dos copias del mismo input terminarían distintas, que es exactamente el defecto que ese
        // componente vino a cerrar. Esta prop sigue recibiendo el TEXTO porque es API publicada;
        // el componente pasa el evento, como el resto de los envoltorios nativos.
        <KapiPanelSearch
          placeholder={search.placeholder}
          value={search.value}
          {...(search["aria-label"] === undefined ? {} : { "aria-label": search["aria-label"] })}
          onChange={(e) => search.onChange?.(e.target.value)}
        />
      )}
      {sections.map((section, idx) => (
        <div key={section.id} className="kapi-ctxsection">
          {idx > 0 && <div className="kapi-ctxdivider" />}
          {section.label && <div className="kapi-ct kapi-ctxlabel">{section.label}</div>}
          <CtxSlidingList
            active={activeIdIn(section.items, activeId)}
            slots={{
              list: slot(CONTEXT_PANEL_SLOTS, "list", classNames),
              indicator: slot(CONTEXT_PANEL_SLOTS, "indicator", classNames)
            }}
          >
            {section.items.map((item) => (
              <ItemView
                key={item.id}
                item={item}
                active={item.id === activeId}
                onSelect={onSelect}
                newTabLabel={link.newTab}
                classNames={classNames}
              />
            ))}
          </CtxSlidingList>
        </div>
      ))}
      {hint && <div className="kapi-hint">{hint}</div>}
    </>
  );
};

export type KapiContextPanelLabels = {
  resize: string;
  /** Botón de plegar (sin `collapseLabel`). */
  collapse: string;
  /** Botón de reabrir (sin `expandLabel`). */
  expand: string;
  /** Nombre del `<aside>` (sin `aria-label`). */
  region: string;
};

export const DEFAULT_CONTEXT_PANEL_LABELS: KapiContextPanelLabels = {
  resize: "Redimensionar panel",
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel contextual"
};

/** Panel de contexto genérico: todo el contenido llega por props (nada atado a un módulo). */
export const KapiContextPanel = <Id extends string = string>({
  title,
  actions,
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  collapseLabel: collapseLabelProp,
  expandLabel: expandLabelProp,
  side = "left",
  collapsedMode = "mini",
  resizable = false,
  minWidth = DEFAULT_CTXPANEL_MIN_WIDTH,
  maxWidth = DEFAULT_CTXPANEL_MAX_WIDTH,
  "aria-label": ariaLabelProp,
  labels,
  className,
  classNames,
  style,
  id,
  ref,
  ...body
}: KapiContextPanelProps<Id>) => {
  const tx = useLabels("contextPanel", DEFAULT_CONTEXT_PANEL_LABELS, labels);
  const collapseLabel = collapseLabelProp ?? tx.collapse;
  const expandLabel = expandLabelProp ?? tx.expand;
  const ariaLabel = ariaLabelProp ?? tx.region;
  const [isCollapsed, setCollapsed] = useControllableState(
    collapsed,
    defaultCollapsed ?? false,
    onCollapsedChange
  );
  // null = untouched: the base CSS width applies.
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const asideRefs = useMergedRefs(asideRef, ref);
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
    setCollapsed(next);
  };
  // Valor del contexto del modo mini, estable entre renders: un objeto nuevo cada vez volvería a
  // dibujar a todos los ítems que lo leen. `toggle` cambia en cada render (y `onCollapsedChange` suele
  // ser inline), así que `expand` lee el último al momento del clic.
  const toggleLatest = useRef(toggle);
  useLayoutEffect(() => {
    toggleLatest.current = toggle;
  });
  const miniState = useMemo<KapiPanelMiniState>(
    () => ({
      mini: true,
      // `toggle(next)` recibe el estado plegado pedido: `false` despliega.
      expand: () => toggleLatest.current(false),
      tooltipSide: side === "right" ? "start" : "end"
    }),
    [side]
  );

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
    setLiveWidth(
      ctxPanelWidthFromDrag(
        physicalSide(side, directionOf(e.currentTarget)),
        drag.startWidth,
        drag.startX,
        e.clientX,
        minWidth,
        maxWidth
      )
    );
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setResizing(false);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const next = stepCtxPanelWidth(
      physicalSide(side, directionOf(e.currentTarget)),
      currentWidth(),
      e.key,
      minWidth,
      maxWidth
    );
    if (next === null) return;
    e.preventDefault();
    setLiveWidth(next);
  };

  if (isCollapsed) {
    const mini = collapsedMode === "mini";
    return (
      <aside
        ref={ref}
        id={id}
        {...slot(
          CONTEXT_PANEL_SLOTS,
          "root",
          classNames,
          ctxPanelClasses({ side, collapsed: true }),
          mini && "is-mini kapi-navmini",
          className
        )}
        style={style}
        aria-label={ariaLabel}
      >
        <button
          ref={toggleRef}
          type="button"
          className="kapi-paneltoggle"
          onClick={() => toggle(false)}
          aria-label={expandLabel}
        >
          <UnfoldIcon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        {mini && (
          <KapiPanelMiniContext.Provider value={miniState}>
            <KapiContextSections {...body} labels={labels} classNames={classNames} />
          </KapiPanelMiniContext.Provider>
        )}
      </aside>
    );
  }

  return (
    <aside
      ref={asideRefs}
      id={id}
      {...slot(CONTEXT_PANEL_SLOTS, "root", classNames, ctxPanelClasses({ side, resizing }), className)}
      aria-label={ariaLabel}
      data-resizable={resizable || undefined}
      style={resizable && liveWidth !== null ? { ...style, width: liveWidth } : style}
    >
      {resizable && (
        <div
          {...slot(CONTEXT_PANEL_SLOTS, "resize", classNames)}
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
      <div {...slot(CONTEXT_PANEL_SLOTS, "head", classNames)}>
        <span>{title}</span>
        <div {...slot(CONTEXT_PANEL_SLOTS, "actions", classNames)}>
          {actions}
          {canCollapse({ collapsed, defaultCollapsed, onCollapsedChange }) && (
            <button
              ref={toggleRef}
              type="button"
              className="kapi-paneltoggle"
              onClick={() => toggle(true)}
              aria-label={collapseLabel}
            >
              <FoldIcon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <KapiContextSections {...body} labels={labels} classNames={classNames} />
    </aside>
  );
};
