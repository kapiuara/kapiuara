import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { Bell } from "lucide-react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { assignRef, focusLeaves } from "../inputs/fieldLogic";
import { focusedMenuIndex, menuKeyIntent, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import { KapiOverlayPortal } from "../overlays/overlayPortal";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { NOTIFICATION_BELL_SLOTS } from "./notificationBellSlots";
import {
  NOTIFICATION_BELL_PLACEMENT,
  badgeText,
  bellTriggerLabel,
  unreadCount
} from "./notificationBellLogic";
import { useRemovedFocus } from "./notificationFocus";
import { NotificationItem, type KapiNotification } from "./notificationItem";
import { KapiTabPanel, KapiTabs } from "../navigation/KapiTabs";
import { useDismiss } from "../../hooks/useDismiss";
import "./KapiNotificationBell.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { activeElementOf } from "../../hooks/ownerDocument";

export type {
  KapiNotification,
  KapiNotificationAction,
  KapiNotificationReason,
  KapiNotificationSource
} from "./notificationItem";

/** Pestaña del panel de `KapiNotificationBell`. */
export type KapiNotificationTab = "all" | "unread";

export type KapiNotificationBellLabels = {
  /** Título del panel y base del nombre accesible de la campana. */
  title: string;
  /** Sufijo del conteo en el nombre accesible: "Notificaciones, 3 sin leer". */
  unread: string;
  /** Marca (solo lectores de pantalla) de cada ítem no leído. */
  unreadItem: string;
  markAllRead: string;
  viewAll: string;
  /** Segundo enlace del pie (`onPreferences`). */
  preferences: string;
  /** Enlace del motivo de un ítem (lo pisa `reason.linkLabel`). */
  reasonLink: string;
  /** Nombre accesible de las pestañas. */
  tabs: string;
  tabAll: string;
  tabUnread: string;
  /** Pestaña «Sin leer» sin nada por leer. */
  emptyUnread: string;
  /** Lista vacía (lo pisa `emptyMessage`). */
  empty: string;
  loading: string;
};

export const DEFAULT_NOTIFICATION_BELL_LABELS: KapiNotificationBellLabels = {
  title: "Notificaciones",
  unread: "sin leer",
  unreadItem: "Sin leer",
  markAllRead: "Marcar todas como leídas",
  viewAll: "Ver todas",
  preferences: "Preferencias",
  reasonLink: "Configurar",
  tabs: "Filtrar notificaciones",
  tabAll: "Todas",
  tabUnread: "Sin leer",
  emptyUnread: "No tienes notificaciones sin leer",
  empty: "No tienes notificaciones",
  loading: "Cargando notificaciones…"
};

/** Partes de `KapiNotificationBell` que acepta `classNames` (el botón y el panel; ver `notificationBellSlots.ts`). */
export type KapiNotificationBellClassNames = KapiClassNames<"notificationBell">;

type OwnKeys = "children" | "type" | "onChange" | "onSelect" | "defaultValue" | "value";

/** Los atributos nativos (`className`, `style`, `id`, `onClick`, `aria-label`…) van al botón de la campana. */
export type KapiNotificationBellProps<Id extends string = string> = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  OwnKeys
> & {
  /** Notificaciones a listar, en el orden en que se muestran. */
  items: readonly KapiNotification<Id>[];
  /** Click (o Enter) en un ítem; después el panel se cierra. El evento permite `preventDefault` en enlaces (router). */
  onItemSelect?: ((item: KapiNotification<Id>, event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Muestra "Marcar todas como leídas" (solo si hay no leídas). */
  onMarkAllRead?: (() => void) | undefined;
  /** Muestra el pie "Ver todas"; después el panel se cierra. */
  onViewAll?: (() => void) | undefined;
  /** Muestra "Preferencias" en el pie, junto a "Ver todas"; después el panel se cierra. */
  onPreferences?: (() => void) | undefined;
  /** Pestañas "Todas" y "Sin leer" sobre la lista. */
  tabs?: boolean | undefined;
  /** Con `tabs`: pestaña activa (controlada). */
  tab?: KapiNotificationTab | undefined;
  /** Con `tabs`: pestaña al montar (sin controlar). @default "all" */
  defaultTab?: KapiNotificationTab | undefined;
  /** Con `tabs`: cambio de pestaña. */
  onTabChange?: ((tab: KapiNotificationTab) => void) | undefined;
  /** Muestra el estado de carga en lugar de la lista. */
  loading?: boolean | undefined;
  /** Contenido de la lista vacía; pisa `labels.empty`. */
  emptyMessage?: ReactNode;
  /**
   * Tope del badge: por encima muestra `max+`.
   * @default 9
   */
  max?: number | undefined;
  /** Panel abierto (controlado). */
  open?: boolean | undefined;
  /** Panel abierto al montar (no controlado). */
  defaultOpen?: boolean | undefined;
  /** Cambio de apertura (campana, Escape, click afuera, elegir un ítem o "Ver todas"). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Textos de la campana y el panel. */
  labels?: KapiLabelsOverride<KapiNotificationBellLabels> | undefined;
  /** Hora de referencia de las fechas relativas (tests y capturas deterministas). Sin valor, el reloj real. */
  now?: Date | undefined;
  /** Ref al botón de la campana. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /**
   * Clases por parte (`root`, `badge`, `panel`, `item`…): `classNames={{ panel: "mi-panel" }}`. Se
   * suman a las propias, sin reemplazarlas. Cada parte además lleva
   * `data-slot="notificationBell-<parte>"`.
   */
  classNames?: KapiNotificationBellClassNames | undefined;
};

const TABS: readonly KapiNotificationTab[] = ["all", "unread"];

const ITEM_SELECTOR = "[data-menu-index]";

const focusFirstIn = (panel: HTMLElement | null) =>
  (panel?.querySelector<HTMLElement>(ITEM_SELECTOR) ?? panel)?.focus();

/**
 * Campana de notificaciones: botón con badge de no leídas que abre un panel no modal (`role="dialog"`)
 * portaleado a `.kapi` y posicionado con `usePlacement`. Al abrir enfoca la primera notificación;
 * las flechas, Home y End recorren la lista (con vuelta); Escape cierra y devuelve el foco a la campana;
 * click afuera o sacar el foco del panel lo cierran. Las acciones y el enlace del motivo de cada ítem se
 * alcanzan con Tab.
 */
export function KapiNotificationBell<Id extends string = string>({
  items,
  onItemSelect,
  onMarkAllRead,
  onViewAll,
  onPreferences,
  tabs = false,
  tab: tabProp,
  defaultTab = "all",
  onTabChange,
  loading = false,
  emptyMessage,
  max = 9,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  now: nowProp,
  ref,
  className,
  classNames,
  onClick,
  "aria-label": ariaLabel,
  ...rest
}: KapiNotificationBellProps<Id>) {
  const tx = useLabels("notificationBell", DEFAULT_NOTIFICATION_BELL_LABELS, labels);
  const locale = useKapiFormatLocale();
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const panelId = useId();
  const titleId = useId();
  const tabsId = useId();
  const [tab, setTab] = useControllableState(tabProp, defaultTab, onTabChange);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const keepFocus = useRemovedFocus(panelRef);
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setRoot(open ? resolveKapiRoot(triggerRef.current) : null);
  }, [open]);

  const { style: placeStyle } = usePlacement({
    open,
    enabled: !!root,
    anchor: triggerRef,
    floatingRef: panelRef,
    // El panel toma el foco al abrir: oculto no podría recibirlo.
    hideUntilPlaced: false,
    ...NOTIFICATION_BELL_PLACEMENT
  });

  const itemEls = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);
  const focusFirst = () => focusFirstIn(panelRef.current);

  // Al abrir (cuando el portal ya montó): primera notificación, o el panel si no hay ninguna.
  useEffect(() => {
    if (open && root) focusFirstIn(panelRef.current);
  }, [open, root]);

  const onLayerKeyDown = useDismiss(open, {
    zones: [panelRef, triggerRef],
    onDismiss: (reason) => {
      setOpen(false);
      if (reason === "escape") triggerRef.current?.focus();
    }
  });

  const closeAndReturn = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const unread = unreadCount(items);
  const badge = badgeText(unread, max);
  const onlyUnread = tabs && tab === "unread";
  const shown = onlyUnread ? items.filter((item) => !item.read) : items;

  const onTriggerClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    setOpen(!open);
  };

  const onPanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(e.key);
    if (intent.kind !== "move") return onLayerKeyDown(e);
    // Inicio y Fin sobre una pestaña ya los usaron las pestañas.
    if (e.defaultPrevented) return;
    const list = itemEls();
    if (list.length === 0) return;
    e.preventDefault();
    // Mismo motor de teclado que los menús (`data-menu-index` en cada ítem); toda notificación es enfocable,
    // así que la lista de índices habilitados es la lista completa.
    // Desde una acción o el enlace del motivo se sigue desde su ítem.
    const active = activeElementOf(e.currentTarget);
    const next = nextEnabledIndex(
      focusedMenuIndex(active?.closest("li")?.querySelector(ITEM_SELECTOR) ?? active),
      intent.dir,
      list.map((_, i) => i)
    );
    list[next]?.focus();
  };

  // Sacar el foco del panel (Tab al final, click en otro control) lo cierra sin robar el foco.
  const onPanelBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    keepFocus.onBlur();
    if (focusLeaves(e.relatedTarget, panelRef.current, triggerRef.current) && e.relatedTarget) setOpen(false);
  };

  const markAll = () => {
    onMarkAllRead?.();
    // Siempre al primer ítem: si el consumidor marca todas en este render, el botón desaparece y el foco
    // se perdería; si no (marcado asíncrono), el foco igual queda en la lista, cerca de lo que cambió.
    focusFirst();
  };

  const now = nowProp ?? new Date();

  const footLink = (label: string, onChoose: () => void) => (
    <button
      type="button"
      {...slot(NOTIFICATION_BELL_SLOTS, "link", classNames)}
      onClick={() => {
        onChoose();
        closeAndReturn();
      }}
    >
      {label}
    </button>
  );

  const body = loading ? (
    <div {...slot(NOTIFICATION_BELL_SLOTS, "state", classNames)} role="status">
      <span className="kapi-spinner kapi-spinner--sm" aria-hidden="true" />
      {tx.loading}
    </div>
  ) : shown.length === 0 ? (
    <div {...slot(NOTIFICATION_BELL_SLOTS, "state", classNames)}>
      {onlyUnread && items.length > 0 ? tx.emptyUnread : (emptyMessage ?? tx.empty)}
    </div>
  ) : (
    <ul {...slot(NOTIFICATION_BELL_SLOTS, "list", classNames)} aria-labelledby={titleId}>
      {shown.map((item, index) => (
        <NotificationItem
          key={item.id}
          item={item}
          index={index}
          part={(name, ...extra) => slot(NOTIFICATION_BELL_SLOTS, name, classNames, ...extra)}
          now={now}
          locale={locale}
          labels={tx}
          onSelect={(e) => {
            onItemSelect?.(item, e);
            closeAndReturn();
          }}
          onLeave={closeAndReturn}
        />
      ))}
    </ul>
  );

  return (
    <>
      <button
        {...rest}
        ref={(el) => {
          triggerRef.current = el;
          assignRef(ref, el);
        }}
        type="button"
        {...slot(NOTIFICATION_BELL_SLOTS, "root", classNames, className)}
        aria-label={ariaLabel ?? bellTriggerLabel(tx.title, unread, tx.unread)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onTriggerClick}
        onKeyDown={(e) => {
          rest.onKeyDown?.(e);
          onLayerKeyDown(e);
        }}
      >
        <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
        {badge && (
          <span {...slot(NOTIFICATION_BELL_SLOTS, "badge", classNames)} aria-hidden="true">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <KapiOverlayPortal root={root}>
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            {...slot(NOTIFICATION_BELL_SLOTS, "panel", classNames)}
            style={placeStyle}
            onKeyDown={onPanelKeyDown}
            onFocus={keepFocus.onFocus}
            onBlur={onPanelBlur}
          >
            <div {...slot(NOTIFICATION_BELL_SLOTS, "head", classNames)}>
              <h2 id={titleId} {...slot(NOTIFICATION_BELL_SLOTS, "title", classNames)}>
                {tx.title}
              </h2>
              {onMarkAllRead && unread > 0 && !loading && (
                <button
                  type="button"
                  {...slot(NOTIFICATION_BELL_SLOTS, "link", classNames)}
                  onClick={markAll}
                >
                  {tx.markAllRead}
                </button>
              )}
            </div>
            {tabs ? (
              <>
                <div {...slot(NOTIFICATION_BELL_SLOTS, "tabs", classNames)}>
                  <KapiTabs
                    idBase={tabsId}
                    size="sm"
                    overflow="scroll"
                    aria-label={tx.tabs}
                    value={tab}
                    onChange={setTab}
                    items={[
                      { id: "all", label: tx.tabAll },
                      { id: "unread", label: tx.tabUnread, count: unread > 0 ? unread : undefined }
                    ]}
                  />
                </div>
                {TABS.map((id) => (
                  <KapiTabPanel key={id} idBase={tabsId} tabId={id} active={id === tab} fill>
                    {body}
                  </KapiTabPanel>
                ))}
              </>
            ) : (
              body
            )}
            {(onViewAll || onPreferences) && (
              <div
                {...slot(
                  NOTIFICATION_BELL_SLOTS,
                  "foot",
                  classNames,
                  onViewAll && onPreferences && "kapi-bell__foot--split"
                )}
              >
                {onViewAll && footLink(tx.viewAll, onViewAll)}
                {onPreferences && footLink(tx.preferences, onPreferences)}
              </div>
            )}
          </div>
        </KapiOverlayPortal>
      )}
    </>
  );
}
