// Fechas para mostrar: relativa ("hace 5 minutos"), absoluta ("12 mar 2026") y el valor ISO del
// atributo `dateTime` de `<time>`. Pura.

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

/* Un `Intl.DateTimeFormat` por locale y opciones: crearlo cuesta mucho más que formatear, y una tabla
   formatea una fecha por celda en cada render. */
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const dateFormatFor = (locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = dateFormats.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options);
    dateFormats.set(key, f);
  }
  return f;
};

const timeOf = (date: Date | string): number => (typeof date === "string" ? new Date(date) : date).getTime();

/**
 * Valor del atributo `dateTime` de `<time>`: ISO para un `Date`, el string tal cual; `null` si la
 * fecha es inválida (`toISOString` lanza con un `Date` inválido y tumbaría el render).
 */
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

export const isoDateTime = (date: Date | string): string | null => {
  if (!Number.isFinite(timeOf(date))) return null;
  // Un string ISO (fecha o fecha y hora) va tal cual; otro formato parseable se normaliza a ISO, que es lo
  // único válido en `<time dateTime>`.
  if (typeof date === "string" && ISO_DATE_RE.test(date)) return date;
  return (typeof date === "string" ? new Date(date) : date).toISOString();
};

/**
 * Fecha relativa a `now` con `Intl.RelativeTimeFormat` ("ahora", "hace 5 minutos", "ayer",
 * "hace 2 semanas", "dentro de 10 minutos"…). Acepta `Date` o string parseable; una fecha inválida
 * devuelve "". Trunca en vez de redondear: 59,5 minutos es "hace 59 minutos", nunca "hace 60 minutos".
 */
export const formatRelativeTime = (date: Date | string, now: Date = new Date(), locale = "es"): string => {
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

const startOfDay = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Etiqueta de un día para separadores de un hilo, según el día local respecto de `now`: hoy y ayer salen de
 * `Intl.RelativeTimeFormat` con `numeric: "auto"` ("hoy", "ayer"); de 2 a 6 días atrás, el nombre del día
 * ("miércoles"); más viejo, día y mes ("12 de marzo") y, de otro año, día, mes y año. Una fecha inválida
 * devuelve "".
 */
export const formatDayLabel = (date: Date, now: Date = new Date(), locale = "es"): string => {
  if (!Number.isFinite(date.getTime())) return "";
  // Diferencia en días de calendario (no en 24 h), redondeada por si el día tiene 23 o 25 h (cambio de hora).
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (days >= 0 && days <= 1) return formatterFor(locale).format(-days, "day");
  if (days >= 2 && days <= 6) return dateFormatFor(locale, { weekday: "long" }).format(date);
  const sameYear = date.getFullYear() === now.getFullYear();
  return dateFormatFor(
    locale,
    sameYear ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }
  ).format(date);
};

/**
 * Fecha absoluta con `Intl.DateTimeFormat` (default `{ dateStyle: "medium" }`: "12 mar 2026").
 * Acepta `Date` o string parseable; una fecha inválida devuelve "".
 */
export const formatDate = (
  date: Date | string,
  locale = "es",
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }
): string => {
  const time = timeOf(date);
  if (!Number.isFinite(time)) return "";
  return dateFormatFor(locale, options).format(time);
};
