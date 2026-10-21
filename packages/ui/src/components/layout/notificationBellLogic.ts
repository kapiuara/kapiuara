// Lógica pura de CapyNotificationBell: conteo, badge, nombre accesible y fecha relativa.

/** Posición del panel: debajo de la campana, alineado a su borde final (la campana suele ir a la derecha). */
export const NOTIFICATION_BELL_PLACEMENT = { side: "bottom", align: "end", offset: 6, margin: 8 } as const;

/** Cantidad de notificaciones sin leer: todo ítem sin `read: true` cuenta como no leído. */
export const unreadCount = (items: ReadonlyArray<{ read?: boolean }>): number =>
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

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const formatters = new Map<string, Intl.RelativeTimeFormat>();
const formatterFor = (locale: string) => {
  let f = formatters.get(locale);
  if (!f) {
    f = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    formatters.set(locale, f);
  }
  return f;
};

const timeOf = (date: Date | string): number => (typeof date === "string" ? new Date(date) : date).getTime();

/**
 * Valor del atributo `dateTime` de `<time>`: ISO para un `Date`, el string tal cual; `null` si la
 * fecha es inválida (`toISOString` lanza con un `Date` inválido y tumbaría el render).
 */
export const notificationDateTime = (date: Date | string): string | null => {
  if (!Number.isFinite(timeOf(date))) return null;
  return typeof date === "string" ? date : date.toISOString();
};

/**
 * Fecha relativa a `now` con `Intl.RelativeTimeFormat` ("ahora", "hace 5 minutos", "ayer",
 * "hace 2 semanas"…). Acepta `Date` o string parseable; una fecha inválida devuelve "". Trunca en vez de
 * redondear: 59,5 minutos es "hace 59 minutos", nunca "hace 60 minutos".
 */
export const relativeTime = (date: Date | string, now: Date = new Date(), locale = "es"): string => {
  const time = timeOf(date);
  if (!Number.isFinite(time)) return "";
  const diff = time - now.getTime();
  const abs = Math.abs(diff);
  const rtf = formatterFor(locale);
  if (abs < MINUTE) return rtf.format(0, "second");
  if (abs < HOUR) return rtf.format(Math.trunc(diff / MINUTE), "minute");
  if (abs < DAY) return rtf.format(Math.trunc(diff / HOUR), "hour");
  if (abs < WEEK) return rtf.format(Math.trunc(diff / DAY), "day");
  if (abs < MONTH) return rtf.format(Math.trunc(diff / WEEK), "week");
  if (abs < YEAR) return rtf.format(Math.trunc(diff / MONTH), "month");
  return rtf.format(Math.trunc(diff / YEAR), "year");
};
