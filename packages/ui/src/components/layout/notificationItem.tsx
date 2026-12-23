import { useId, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { formatRelativeTime } from "../../hooks/dateFormat";
import { KapiBadge } from "../display/KapiBadge";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiSlotAttrs } from "../slotsLogic";
import type { KapiToneName } from "../tone";
import { notificationDateTime } from "./notificationBellLogic";
import "./notificationItem.css";

/** Sistema del que viene una notificación. */
export type KapiNotificationSource = {
  /** Identificador del sistema (no se muestra). */
  id: string;
  /** Nombre del sistema, siempre a la vista. */
  label: string;
  /** Ícono del sistema (lucide-react) junto al nombre; sin él va un punto de color. */
  icon?: ReactNode;
  /** Color del punto o del ícono: un `KapiTone` o una familia de la app (`toneFamilies`). @default "neutral" */
  tone?: KapiToneName | undefined;
};

/** Por qué llega una notificación, con el enlace para cambiarlo. */
export type KapiNotificationReason = {
  /** El motivo («Porque sigues este trámite.»). */
  text: ReactNode;
  /** A dónde lleva el enlace. */
  href?: string | undefined;
  /** Click en el enlace; sin `href` dibuja un botón. El evento permite `preventDefault` (router). */
  onClick?: ((event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Texto del enlace; sin él, `labels.reasonLink`. */
  linkLabel?: string | undefined;
};

/** Acción rápida de una notificación (marcar como leída, abrir, dejar de recibir). */
export type KapiNotificationAction = {
  /** Id único dentro de la notificación. */
  id: string;
  /** Texto de la acción, siempre a la vista. */
  label: string;
  /** Ícono (lucide-react) antes del texto. */
  icon?: ReactNode;
  /** Con `href` la acción es un enlace (y en la campana cierra el panel). */
  href?: string | undefined;
  /** Click en la acción. En un enlace, `preventDefault` permite navegar con el router. */
  onClick?: ((event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Acción no disponible. */
  disabled?: boolean | undefined;
};

/** Una notificación de `KapiNotificationBell` y `KapiNotificationList`. */
export type KapiNotification<Id extends string = string> = {
  /** Identificador estable (clave de la lista y lo que recibe `onItemSelect`). */
  id: Id;
  /** Título (en negrita). */
  title: ReactNode;
  /** Texto secundario debajo del título. */
  description?: ReactNode;
  /** Fecha de la notificación; se muestra relativa ("hace 5 minutos") y agrupa por día en la bandeja. */
  date?: Date | string | undefined;
  /** Fecha ya escrita por la app: se muestra en lugar de la relativa. `date` sigue siendo la que agrupa. */
  dateText?: string | undefined;
  /** Ya leída; sin valor cuenta como no leída (resaltada y en el badge). */
  read?: boolean | undefined;
  /** Ícono a la izquierda. */
  icon?: ReactNode;
  /** Con `href` el ítem es un enlace; sin él, un botón. */
  href?: string | undefined;
  /** Sistema de origen: su nombre con un ícono o un color. */
  source?: KapiNotificationSource | undefined;
  /** Por qué llega: un texto, o un texto con su enlace. */
  reason?: string | KapiNotificationReason | undefined;
  /** Acciones rápidas, a la vista debajo del texto. */
  actions?: readonly KapiNotificationAction[] | undefined;
};

/** Partes del ítem; la campana y la bandeja las declaran en su propia tabla de slots. */
export type NotificationItemPart =
  | "row"
  | "content"
  | "item"
  | "icon"
  | "body"
  | "itemTitle"
  | "description"
  | "meta"
  | "source"
  | "date"
  | "dot"
  | "extra"
  | "reason"
  | "reasonLink"
  | "actions";

type NotificationItemProps<Id extends string> = {
  item: KapiNotification<Id>;
  /** Posición en la lista (`data-menu-index`, el teclado de la campana). */
  index: number;
  part: (name: NotificationItemPart, ...extra: Array<string | false | undefined>) => KapiSlotAttrs;
  now: Date;
  locale: string;
  labels: { unreadItem: string; reasonLink: string };
  /** Sin `onSelect` ni `href`, el ítem no es un control. */
  onSelect?: ((event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Se navegó con el enlace de una acción o del motivo. */
  onLeave?: (() => void) | undefined;
  /** Control antes del ítem (la casilla de la bandeja); recibe el id del título para nombrarse. */
  leading?: ((titleId: string) => ReactNode) | undefined;
  /** Dibuja la fila aunque no haya motivo, acciones ni casilla: la bandeja la usa siempre. */
  row?: boolean | undefined;
};

/**
 * El ítem de la campana y de la bandeja. Lo que se elige (`item`) y los demás controles (motivo, acciones,
 * casilla) son hermanos: nunca hay un control dentro de otro. En la campana, sin motivo ni acciones es
 * sólo el `item`, el marcado de siempre.
 */
export const NotificationItem = <Id extends string>({
  item,
  index,
  part,
  now,
  locale,
  labels,
  onSelect,
  onLeave,
  leading,
  row = false
}: NotificationItemProps<Id>) => {
  const uid = useId();
  const titleId = `${uid}-title`;
  const { source, actions } = item;
  const reason = typeof item.reason === "string" ? { text: item.reason } : item.reason;
  // Una lista vacía de acciones conserva la fila: al usarse la última, el ítem no se vuelve a montar.
  const hasExtra = reason !== undefined || actions !== undefined;
  const asRow = row || hasExtra || leading !== undefined;
  const unread = !item.read;

  const dateTime = item.date === undefined ? null : notificationDateTime(item.date);
  const dateLabel = item.dateText ?? (dateTime === null ? null : formatRelativeTime(item.date!, now, locale));
  const date =
    dateLabel === null ? null : dateTime === null ? (
      <span {...part("date")}>{dateLabel}</span>
    ) : (
      <time {...part("date")} dateTime={dateTime}>
        {dateLabel}
      </time>
    );

  const content = (
    <>
      {item.icon && (
        <span {...part("icon")} aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span {...part("body")}>
        <span {...part("itemTitle")} {...(asRow && { id: titleId })}>
          {item.title}
        </span>
        {item.description && <span {...part("description")}>{item.description}</span>}
        {source ? (
          <span {...part("meta")}>
            <KapiBadge
              variant="plain"
              size="sm"
              tone={source.tone}
              dot={source.icon == null}
              icon={source.icon}
              {...part("source")}
            >
              {source.label}
            </KapiBadge>
            {date}
          </span>
        ) : (
          date
        )}
      </span>
      {unread && (
        <span {...part("dot")}>
          <span className="kapi-bell__sr">{labels.unreadItem}</span>
        </span>
      )}
    </>
  );
  const itemProps = { ...part("item", unread && "is-unread"), "data-menu-index": index, onClick: onSelect };
  const main = item.href ? (
    <a {...itemProps} href={item.href}>
      {content}
    </a>
  ) : onSelect ? (
    <button {...itemProps} type="button">
      {content}
    </button>
  ) : (
    <div {...part("item", unread && "is-unread", "is-static")}>{content}</div>
  );
  if (!asRow) return <li>{main}</li>;

  const reasonLinkId = `${uid}-reason`;
  const reasonLink = reason &&
    (reason.href !== undefined || reason.onClick !== undefined) && {
      ...part("reasonLink", "kapi-link"),
      id: reasonLinkId,
      // «Configurar» repetido por ítem no dice de cuál es: el nombre suma el título.
      "aria-labelledby": `${reasonLinkId} ${titleId}`,
      children: reason.linkLabel ?? labels.reasonLink
    };

  return (
    <li {...part("row", unread && "is-unread", item.icon != null && "has-icon")}>
      {leading?.(titleId)}
      <div {...part("content")}>
        {main}
        {hasExtra && (
          <div {...part("extra")}>
            {reason && (
              <div {...part("reason")}>
                <span>{reason.text}</span>
                {reasonLink &&
                  (reason.href !== undefined ? (
                    <a
                      {...reasonLink}
                      href={reason.href}
                      onClick={(e) => {
                        reason.onClick?.(e);
                        onLeave?.();
                      }}
                    />
                  ) : (
                    <button {...reasonLink} type="button" onClick={reason.onClick} />
                  ))}
              </div>
            )}
            {actions && actions.length > 0 && (
              <div {...part("actions")}>
                {actions.map((action, i) => {
                  const actionId = `${uid}-action-${i}`;
                  return (
                    <KapiButton
                      key={action.id}
                      id={actionId}
                      aria-labelledby={`${actionId} ${titleId}`}
                      size="xs"
                      variant="ghost"
                      icon={action.icon}
                      disabled={action.disabled}
                      {...(action.href !== undefined && { render: <a href={action.href} /> })}
                      onClick={(e: ReactMouseEvent<HTMLElement>) => {
                        action.onClick?.(e);
                        if (action.href !== undefined) onLeave?.();
                      }}
                    >
                      {action.label}
                    </KapiButton>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
};
