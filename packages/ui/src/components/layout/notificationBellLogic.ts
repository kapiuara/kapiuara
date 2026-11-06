// Lógica pura de KapiNotificationBell: conteo, badge y nombre accesible. La fecha relativa es
// `formatRelativeTime` (hooks/dateFormat), compartida con el resto del DS.
import { isoDateTime } from "../../hooks/dateFormat";

/** Posición del panel: debajo de la campana, alineado a su borde final (la campana suele ir a la derecha). */
export const NOTIFICATION_BELL_PLACEMENT = { side: "bottom", align: "end", offset: 6, margin: 8 } as const;

/** Cantidad de notificaciones sin leer: todo ítem sin `read: true` cuenta como no leído. */
export const unreadCount = (items: ReadonlyArray<{ read?: boolean | undefined }>): number =>
  items.reduce((n, item) => (item.read ? n : n + 1), 0);

/** Texto del badge: vacío con 0 (se oculta), el número hasta `max` y `max+` por encima. */
export const badgeText = (count: number, max = 9): string => {
  if (!Number.isFinite(count)) return "";
  const n = Math.floor(count);
  if (n <= 0) return "";
  return n > max ? `${max}+` : String(n);
};

/** Nombre accesible del disparador: "Notificaciones" o "Notificaciones, 3 sin leer" (conteo real). */
export const bellTriggerLabel = (title: string, count: number, unreadSuffix: string): string =>
  count > 0 ? `${title}, ${count} ${unreadSuffix}` : title;

/**
 * Valor del atributo `dateTime` de `<time>` de una notificación (ver `isoDateTime`): ISO para un
 * `Date`, el string tal cual y `null` si la fecha es inválida.
 */
export const notificationDateTime = isoDateTime;
