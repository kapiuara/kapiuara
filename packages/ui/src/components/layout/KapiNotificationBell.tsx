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
  notificationDateTime,
  unreadCount
} from "./notificationBellLogic";
import { formatRelativeTime } from "../../hooks/dateFormat";
import { useDismiss } from "../../hooks/useDismiss";
import "./KapiNotificationBell.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { activeElementOf } from "../../hooks/ownerDocument";

/** Una notificación de la campana. */
export type KapiNotification<Id extends string = string> = {
  /** Identificador estable (clave de la lista y lo que recibe `onItemSelect`). */
  id: Id;
  /** Título (en negrita). */
  title: ReactNode;
  /** Texto secundario debajo del título. */
  description?: ReactNode;
  /** Fecha de la notificación; se muestra relativa ("hace 5 minutos"). */
  date?: Date | string | undefined;
  /** Ya leída; sin valor cuenta como no leída (resaltada y en el badge). */
  read?: boolean | undefined;
  /** Ícono a la izquierda. */
  icon?: ReactNode;
  /** Con `href` el ítem es un enlace; sin él, un botón. */
  href?: string | undefined;
};

export type KapiNotificationBellLabels = {
  /** Título del panel y base del nombre accesible de la campana. */
  title: string;
  /** Sufijo del conteo en el nombre accesible: "Notificaciones, 3 sin leer". */
  unread: string;
  /** Marca (solo lectores de pantalla) de cada ítem no leído. */
  unreadItem: string;
  markAllRead: string;
  viewAll: string;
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

const ITEM_SELECTOR = "[data-menu-index]";

const focusFirstIn = (panel: HTMLElement | null) =>
  (panel?.querySelector<HTMLElement>(ITEM_SELECTOR) ?? panel)?.focus();

/**
 * Campana de notificaciones: botón con badge de no leídas que abre un panel no modal (`role="dialog"`)
 * portaleado a `.kapi` y posicionado con `usePlacement`. Al abrir enfoca la primera notificación;
 * las flechas, Home y End recorren la lista (con vuelta); Escape cierra y devuelve el foco a la campana;
 * click afuera o sacar el foco del panel lo cierran.
 */
export function KapiNotificationBell<Id extends string = string>({
  items,
  onItemSelect,
  onMarkAllRead,
  onViewAll,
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

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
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

  const onTriggerClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    setOpen(!open);
  };

  const onPanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(e.key);
    if (intent.kind !== "move") return onLayerKeyDown(e);
    const list = itemEls();
    if (list.length === 0) return;
    e.preventDefault();
    // Mismo motor de teclado que los menús (`data-menu-index` en cada ítem); toda notificación es enfocable,
    // así que la lista de índices habilitados es la lista completa.
    const next = nextEnabledIndex(
      focusedMenuIndex(activeElementOf(e.currentTarget)),
      intent.dir,
      list.map((_, i) => i)
    );
    list[next]?.focus();
  };

  // Sacar el foco del panel (Tab al final, click en otro control) lo cierra sin robar el foco.
  const onPanelBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (focusLeaves(e.relatedTarget, panelRef.current, triggerRef.current) && e.relatedTarget) setOpen(false);
  };

  const markAll = () => {
    onMarkAllRead?.();
    // Siempre al primer ítem: si el consumidor marca todas en este render, el botón desaparece y el foco
    // se perdería; si no (marcado asíncrono), el foco igual queda en la lista, cerca de lo que cambió.
    focusFirst();
  };

  const now = nowProp ?? new Date();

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
            {loading ? (
              <div {...slot(NOTIFICATION_BELL_SLOTS, "state", classNames)} role="status">
                <span className="kapi-spinner kapi-spinner--sm" aria-hidden="true" />
                {tx.loading}
              </div>
            ) : items.length === 0 ? (
              <div {...slot(NOTIFICATION_BELL_SLOTS, "state", classNames)}>{emptyMessage ?? tx.empty}</div>
            ) : (
              <ul {...slot(NOTIFICATION_BELL_SLOTS, "list", classNames)} aria-labelledby={titleId}>
                {items.map((item, index) => {
                  const dateTime = item.date === undefined ? null : notificationDateTime(item.date);
                  const select = (e: ReactMouseEvent<HTMLElement>) => {
                    onItemSelect?.(item, e);
                    closeAndReturn();
                  };
                  const content = (
                    <>
                      {item.icon && (
                        <span {...slot(NOTIFICATION_BELL_SLOTS, "icon", classNames)} aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span {...slot(NOTIFICATION_BELL_SLOTS, "body", classNames)}>
                        <span {...slot(NOTIFICATION_BELL_SLOTS, "itemTitle", classNames)}>{item.title}</span>
                        {item.description && (
                          <span {...slot(NOTIFICATION_BELL_SLOTS, "description", classNames)}>
                            {item.description}
                          </span>
                        )}
                        {dateTime !== null && (
                          <time {...slot(NOTIFICATION_BELL_SLOTS, "date", classNames)} dateTime={dateTime}>
                            {formatRelativeTime(item.date!, now, locale)}
                          </time>
                        )}
                      </span>
                      {!item.read && (
                        <span {...slot(NOTIFICATION_BELL_SLOTS, "dot", classNames)}>
                          <span className="kapi-bell__sr">{tx.unreadItem}</span>
                        </span>
                      )}
                    </>
                  );
                  const itemProps = {
                    ...slot(NOTIFICATION_BELL_SLOTS, "item", classNames, !item.read && "is-unread"),
                    "data-menu-index": index,
                    onClick: select
                  };
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <a {...itemProps} href={item.href}>
                          {content}
                        </a>
                      ) : (
                        <button {...itemProps} type="button">
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {onViewAll && (
              <div {...slot(NOTIFICATION_BELL_SLOTS, "foot", classNames)}>
                <button
                  type="button"
                  {...slot(NOTIFICATION_BELL_SLOTS, "link", classNames)}
                  onClick={() => {
                    onViewAll();
                    closeAndReturn();
                  }}
                >
                  {tx.viewAll}
                </button>
              </div>
            )}
          </div>
        </KapiOverlayPortal>
      )}
    </>
  );
}
