import {
  useCallback,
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
import { Bell } from "lucide-react";
import { resolveKapiuaraRoot } from "../../hooks/kapiuaraRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { useKapiuaraLocale, useLabels } from "../locale/KapiuaraLocaleProvider";
import { assignRef, focusLeaves } from "../inputs/fieldLogic";
import { focusedMenuIndex, menuKeyIntent, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import { KapiuaraOverlayPortal } from "../overlays/overlayPortal";
import { isOutsidePopover } from "../overlays/popoverLogic";
import { joinClasses } from "../rootProps";
import {
  NOTIFICATION_BELL_PLACEMENT,
  badgeText,
  bellTriggerLabel,
  notificationDateTime,
  unreadCount
} from "./notificationBellLogic";
import { formatRelativeTime } from "../../hooks/dateFormat";
import "./KapiuaraNotificationBell.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Una notificación de la campana. */
export type KapiuaraNotification<Id extends string = string> = {
  /** Identificador estable (clave de la lista y lo que recibe `onItemSelect`). */
  id: Id;
  /** Título (en negrita). */
  title: ReactNode;
  /** Texto secundario debajo del título. */
  description?: ReactNode;
  /** Fecha de la notificación; se muestra relativa ("hace 5 minutos"). */
  date?: Date | string;
  /** Ya leída; sin valor cuenta como no leída (resaltada y en el badge). */
  read?: boolean;
  /** Ícono a la izquierda. */
  icon?: ReactNode;
  /** Con `href` el ítem es un enlace; sin él, un botón. */
  href?: string;
};

export type KapiuaraNotificationBellLabels = {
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

export const DEFAULT_NOTIFICATION_BELL_LABELS: KapiuaraNotificationBellLabels = {
  title: "Notificaciones",
  unread: "sin leer",
  unreadItem: "Sin leer",
  markAllRead: "Marcar todas como leídas",
  viewAll: "Ver todas",
  empty: "No tienes notificaciones",
  loading: "Cargando notificaciones…"
};

type OwnKeys = "children" | "type" | "onChange" | "onSelect" | "defaultValue" | "value";

/** Los atributos nativos (`className`, `style`, `id`, `onClick`, `aria-label`…) van al botón de la campana. */
export type KapiuaraNotificationBellProps<Id extends string = string> = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  OwnKeys
> & {
  /** Notificaciones a listar, en el orden en que se muestran. */
  items: KapiuaraNotification<Id>[];
  /** Click (o Enter) en un ítem; después el panel se cierra. El evento permite `preventDefault` en enlaces (router). */
  onItemSelect?: (item: KapiuaraNotification<Id>, event: ReactMouseEvent<HTMLElement>) => void;
  /** Muestra "Marcar todas como leídas" (solo si hay no leídas). */
  onMarkAllRead?: () => void;
  /** Muestra el pie "Ver todas"; después el panel se cierra. */
  onViewAll?: () => void;
  /** Muestra el estado de carga en lugar de la lista. */
  loading?: boolean;
  /** Contenido de la lista vacía; pisa `labels.empty`. */
  emptyMessage?: ReactNode;
  /**
   * Tope del badge: por encima muestra `max+`.
   * @default 9
   */
  max?: number;
  /** Panel abierto (controlado). */
  open?: boolean;
  /** Panel abierto al montar (no controlado). */
  defaultOpen?: boolean;
  /** Cambio de apertura (campana, Escape, click afuera, elegir un ítem o "Ver todas"). */
  onOpenChange?: (open: boolean) => void;
  /** Textos de la campana y el panel. */
  labels?: KapiuaraLabelsOverride<KapiuaraNotificationBellLabels> | undefined;
  /** Hora de referencia de las fechas relativas (tests y capturas deterministas). Sin valor, el reloj real. */
  now?: Date | undefined;
  /** Ref al botón de la campana. */
  ref?: Ref<HTMLButtonElement>;
};

const ITEM_SELECTOR = "[data-menu-index]";

const focusFirstIn = (panel: HTMLElement | null) =>
  (panel?.querySelector<HTMLElement>(ITEM_SELECTOR) ?? panel)?.focus();

/**
 * Campana de notificaciones: botón con badge de no leídas que abre un panel no modal (`role="dialog"`)
 * portaleado a `.kapiuara` y posicionado con `usePlacement`. Al abrir enfoca la primera notificación;
 * las flechas, Home y End recorren la lista (con vuelta); Escape cierra y devuelve el foco a la campana;
 * click afuera o sacar el foco del panel lo cierran.
 */
export function KapiuaraNotificationBell<Id extends string = string>({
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
  onClick,
  "aria-label": ariaLabel,
  ...rest
}: KapiuaraNotificationBellProps<Id>) {
  const tx = useLabels("notificationBell", DEFAULT_NOTIFICATION_BELL_LABELS, labels);
  const locale = useKapiuaraLocale() ?? "es";
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const panelId = useId();
  const titleId = useId();

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );
  const setOpenRef = useRef(setOpen);
  useEffect(() => {
    setOpenRef.current = setOpen;
  });

  useLayoutEffect(() => {
    setRoot(open ? resolveKapiuaraRoot(triggerRef.current) : null);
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      setOpenRef.current(false);
      triggerRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (isOutsidePopover(e.target, [panelRef.current, triggerRef.current])) setOpenRef.current(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open]);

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
    if (intent.kind !== "move") return;
    const list = itemEls();
    if (list.length === 0) return;
    e.preventDefault();
    // Mismo motor de teclado que los menús (`data-menu-index` en cada ítem); toda notificación es enfocable,
    // así que la lista de índices habilitados es la lista completa.
    const next = nextEnabledIndex(
      focusedMenuIndex(document.activeElement),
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
        className={joinClasses("kapiuara-bell", className)}
        aria-label={ariaLabel ?? bellTriggerLabel(tx.title, unread, tx.unread)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onTriggerClick}
      >
        <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
        {badge && (
          <span className="kapiuara-bell__badge" aria-hidden="true">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <KapiuaraOverlayPortal root={root}>
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="kapiuara-bell__panel"
            style={placeStyle}
            onKeyDown={onPanelKeyDown}
            onBlur={onPanelBlur}
          >
            <div className="kapiuara-bell__head">
              <h2 id={titleId} className="kapiuara-bell__title">
                {tx.title}
              </h2>
              {onMarkAllRead && unread > 0 && !loading && (
                <button type="button" className="kapiuara-bell__link" onClick={markAll}>
                  {tx.markAllRead}
                </button>
              )}
            </div>
            {loading ? (
              <div className="kapiuara-bell__state" role="status">
                <span className="kapiuara-spinner kapiuara-spinner--sm" aria-hidden="true" />
                {tx.loading}
              </div>
            ) : items.length === 0 ? (
              <div className="kapiuara-bell__state">{emptyMessage ?? tx.empty}</div>
            ) : (
              <ul className="kapiuara-bell__list" aria-labelledby={titleId}>
                {items.map((item, index) => {
                  const dateTime = item.date === undefined ? null : notificationDateTime(item.date);
                  const select = (e: ReactMouseEvent<HTMLElement>) => {
                    onItemSelect?.(item, e);
                    closeAndReturn();
                  };
                  const content = (
                    <>
                      {item.icon && (
                        <span className="kapiuara-bell__icon" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span className="kapiuara-bell__body">
                        <span className="kapiuara-bell__itemtitle">{item.title}</span>
                        {item.description && <span className="kapiuara-bell__desc">{item.description}</span>}
                        {dateTime !== null && (
                          <time className="kapiuara-bell__date" dateTime={dateTime}>
                            {formatRelativeTime(item.date!, now, locale)}
                          </time>
                        )}
                      </span>
                      {!item.read && (
                        <span className="kapiuara-bell__dot">
                          <span className="kapiuara-bell__sr">{tx.unreadItem}</span>
                        </span>
                      )}
                    </>
                  );
                  const itemProps = {
                    className: joinClasses("kapiuara-bell__item", !item.read && "is-unread"),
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
              <div className="kapiuara-bell__foot">
                <button
                  type="button"
                  className="kapiuara-bell__link"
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
        </KapiuaraOverlayPortal>
      )}
    </>
  );
}
