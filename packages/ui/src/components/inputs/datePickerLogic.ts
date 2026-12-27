// Lógica pura del KapiDatePicker (sin React ni DOM): formato, máscara de teclado,
// parseo y armado de la grilla del calendario. Es lo que se testea.
import { DEFAULT_WEEK_START, type KapiWeekday } from "../locale/localeLogic";

export type KapiDatePickerMode = "date" | "time" | "datetime";

export type CalendarCell = {
  day: number;
  /** `true` si pertenece al mes anterior/siguiente (relleno de la grilla). */
  out: boolean;
  date: Date;
};

export const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre"
] as const;

/** Encabezado de la semana: arranca en lunes. */
export const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"] as const;

/** Nombres completos de los días (lunes primero): nombre accesible de encabezados y días. */
export const WEEKDAY_NAMES = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo"
] as const;

/** Textos de los calendarios (`KapiDatePicker`, `KapiDateRangePicker`); se pisan con `labels`. */
export type KapiCalendarLabels = {
  /** Botón que abre el calendario. */
  openPicker: string;
  prevMonth: string;
  nextMonth: string;
  /** Vaciar el valor. */
  clear: string;
  today: string;
  /** 12 nombres, enero primero. */
  months: ReadonlyArray<string>;
  /** 7 iniciales, lunes primero. */
  weekdays: ReadonlyArray<string>;
  /** 7 nombres completos, lunes primero (nombre accesible de encabezados y días). */
  weekdayNames: ReadonlyArray<string>;
  /** Error de un campo con `label` cuando lo tipeado no es una fecha. */
  inputInvalid: (text: string) => string;
  /** Error de un campo con `label` cuando la fecha tipeada queda fuera de `min`/`max` (`""` sin ese tope). */
  inputOutOfRange: (min: string, max: string) => string;
};

export const DEFAULT_CALENDAR_LABELS: KapiCalendarLabels = {
  openPicker: "Abrir selector",
  prevMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  clear: "Borrar",
  today: "Hoy",
  months: MESES,
  weekdays: WEEKDAYS,
  weekdayNames: WEEKDAY_NAMES,
  inputInvalid: (text) => `«${text}» no es un valor válido.`,
  inputOutOfRange: (min, max) =>
    min && max
      ? `Elige una fecha del ${min} al ${max}.`
      : min
        ? `Elige una fecha desde el ${min}.`
        : `Elige una fecha hasta el ${max}.`
};

/** Nombres del calendario que dependen del locale. */
export type KapiCalendarNames = Pick<KapiCalendarLabels, "months" | "weekdays" | "weekdayNames">;

const ES_CALENDAR_NAMES: KapiCalendarNames = {
  months: MESES,
  weekdays: WEEKDAYS,
  weekdayNames: WEEKDAY_NAMES
};

/**
 * La grilla es gregoriana con números latinos: los nombres y el nombre accesible de cada día se
 * fuerzan a ese calendario aunque el locale use otro por defecto (persa en fa-IR, dígitos árabes…).
 */
const GRID_CALENDAR: Intl.DateTimeFormatOptions = { calendar: "gregory", numberingSystem: "latn" };

const namesCache = new Map<string, KapiCalendarNames>();
const labelsCache = new Map<string, KapiCalendarLabels>();

const intlNames = (locale: string): KapiCalendarNames => {
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, ...GRID_CALENDAR, timeZone: "UTC" });
  const month = fmt({ month: "long" });
  const narrow = fmt({ weekday: "narrow" });
  const long = fmt({ weekday: "long" });
  // En castellano los meses van en minúscula (algunas variantes de CLDR, como es-UY, los capitalizan).
  const spanish = new Intl.Locale(locale).language === "es";
  const months = Array.from({ length: 12 }, (_, m) => {
    const name = month.format(Date.UTC(2024, m, 1));
    return spanish ? name.toLocaleLowerCase(locale) : name;
  });
  // 1/1/2024 fue lunes: la semana arranca en lunes, como la grilla.
  const days = Array.from({ length: 7 }, (_, i) => Date.UTC(2024, 0, 1 + i));
  return {
    months,
    weekdays: days.map((d) => narrow.format(d)),
    weekdayNames: days.map((d) => long.format(d))
  };
};

/**
 * Meses (largo) y días (inicial y largo, lunes primero) de `Intl.DateTimeFormat` para `locale`.
 * Sin locale, o con uno inválido, devuelve los nombres en castellano (`MESES`, `WEEKDAYS`,
 * `WEEKDAY_NAMES`, que coinciden con `Intl` en `es`). Cacheado por locale: seguro en render.
 */
export const calendarNames = (locale?: string): KapiCalendarNames => {
  if (!locale) return ES_CALENDAR_NAMES;
  let names = namesCache.get(locale);
  if (!names) {
    try {
      names = intlNames(locale);
    } catch {
      names = ES_CALENDAR_NAMES;
    }
    namesCache.set(locale, names);
  }
  return names;
};

/**
 * `DEFAULT_CALENDAR_LABELS` con los nombres de `calendarNames(locale)`; sin locale, los defaults
 * tal cual. Devuelve el mismo objeto por locale (sirve como `defaults` estable de `useLabels`).
 */
export const localizedCalendarLabels = (locale?: string): KapiCalendarLabels => {
  if (!locale) return DEFAULT_CALENDAR_LABELS;
  let labels = labelsCache.get(locale);
  if (!labels) {
    labels = { ...DEFAULT_CALENDAR_LABELS, ...calendarNames(locale) };
    labelsCache.set(locale, labels);
  }
  return labels;
};

/** Título del mes visible: "octubre 2026". */
export const monthTitle = (view: Date, months: ReadonlyArray<string> = MESES): string =>
  `${months[view.getMonth()] ?? ""} ${view.getFullYear()}`;

export const pad = (n: number): string => String(n).padStart(2, "0");

/**
 * Minutos de la columna de hora, de a `step` (entero entre 1 y 59; otro valor vuelve a 1). Si el minuto
 * elegido no cae en la grilla (p. ej. tipeado), se suma en orden para que siga marcado.
 */
export const minuteOptions = (step = 1, selected?: number | null): number[] => {
  const s = Number.isInteger(step) && step >= 1 && step <= 59 ? step : 1;
  const list = Array.from({ length: Math.ceil(60 / s) }, (_, i) => i * s);
  if (selected != null && !list.includes(selected)) list.push(selected);
  return list.sort((a, b) => a - b);
};

/**
 * Ancho del campo cuando el picker se dibuja como chip de filtro, en caracteres (`size` del input).
 * Hace falta porque el chip se achica a su contenido y ahí el `width: 100%` de `.kapi-input` no
 * resuelve a nada util: sin `size` el input se queda en los 20 caracteres que el HTML da por
 * omisión, de más para `dd/mm/aaaa` y de menos para `dd/mm/aaaa – dd/mm/aaaa`. Se deriva del
 * placeholder porque es exactamente el molde que se va a tipear, así un placeholder propio también
 * ajusta el ancho. Nunca 0: `size="0"` es inválido y el navegador lo descarta.
 */
export const chipFieldSize = (placeholder: string): number => Math.max(placeholder.trim().length, 1);

export const hasCalendar = (mode: KapiDatePickerMode): boolean => mode === "date" || mode === "datetime";
export const hasTime = (mode: KapiDatePickerMode): boolean => mode === "time" || mode === "datetime";

export const sameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const sameMonth = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** Índice del día de la semana con lunes = 0. */
const weekdayIndex = (d: Date): number => (d.getDay() + 6) % 7;

/** Posición de `d` en una semana que arranca en `weekStartsOn` (0 = primer día de la grilla). */
const weekPosition = (d: Date, weekStartsOn: KapiWeekday): number => (d.getDay() - weekStartsOn + 7) % 7;

/**
 * Una lista de 7 de los `labels` (lunes primero: `weekdays`, `weekdayNames`) en el orden de una
 * semana que arranca en `weekStartsOn` (0 = domingo … 6 = sábado). Con lunes (el default) la
 * devuelve tal cual.
 */
export const weekdayOrder = <T>(
  mondayFirst: ReadonlyArray<T>,
  weekStartsOn: KapiWeekday = DEFAULT_WEEK_START
): T[] => {
  const shift = (weekStartsOn + 6) % 7;
  return Array.from({ length: mondayFirst.length }, (_, i) => mondayFirst[(i + shift) % mondayFirst.length]!);
};

const dayLabelCache = new Map<string, Intl.DateTimeFormat | null>();

/**
 * Formato del nombre accesible de un día para un locale no castellano. `null` en castellano (o con un
 * locale inválido): ahí se usa el molde "lunes 19 de octubre de 2026" con los `labels`.
 */
const dayLabelFormat = (locale: string): Intl.DateTimeFormat | null => {
  if (dayLabelCache.has(locale)) return dayLabelCache.get(locale) ?? null;
  let format: Intl.DateTimeFormat | null = null;
  try {
    if (new Intl.Locale(locale).language !== "es")
      format = new Intl.DateTimeFormat(locale, {
        ...GRID_CALENDAR,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
  } catch {
    format = null;
  }
  dayLabelCache.set(locale, format);
  return format;
};

/**
 * Nombre accesible de un día de la grilla: "lunes 19 de octubre de 2026". Sale de los `labels`
 * (meses y días) para que un override de idioma alcance también al lector de pantalla. Con un
 * `locale` no castellano usa `Intl.DateTimeFormat` ("Monday, October 19, 2026") e ignora `labels`.
 */
export const calendarDayLabel = (
  date: Date,
  labels: Pick<KapiCalendarLabels, "months" | "weekdayNames"> = DEFAULT_CALENDAR_LABELS,
  locale?: string
): string => {
  const format = locale ? dayLabelFormat(locale) : null;
  return format
    ? format.format(date)
    : `${labels.weekdayNames[weekdayIndex(date)] ?? ""} ${date.getDate()} de ${labels.months[date.getMonth()] ?? ""} de ${date.getFullYear()}`;
};

/** Parte la grilla (42 celdas) en semanas de 7, para las filas del `role="grid"`. */
export const calendarRows = <T>(cells: readonly T[]): T[][] => {
  const rows: T[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
};

/** Medianoche del día de `d` (para comparar por día, sin la hora). */
const dayStart = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Una punta de `min`/`max` que limita: presente y no `Invalid Date`. */
const bound = (d: Date | null | undefined): Date | null => (d && !Number.isNaN(d.getTime()) ? d : null);

/**
 * `true` si el día de `date` cae en `[min, max]`, con las dos puntas incluidas. Compara por día (la
 * hora de las tres fechas no cuenta). Sin `min`/`max` (o con un `Invalid Date`) ese lado no limita.
 */
export const dayInBounds = (date: Date, min?: Date | null, max?: Date | null): boolean => {
  const lo = bound(min);
  const hi = bound(max);
  const t = dayStart(date);
  return (!lo || t >= dayStart(lo)) && (!hi || t <= dayStart(hi));
};

/**
 * El día de la punta más cercana si `date` cae fuera de `[min, max]` (por día, a medianoche); si cae
 * dentro, el mismo `date` (misma identidad). Es el tope de la navegación con teclado de la grilla.
 */
export const clampDayToBounds = (date: Date, min?: Date | null, max?: Date | null): Date => {
  const lo = bound(min);
  const hi = bound(max);
  if (lo && dayStart(date) < dayStart(lo)) return new Date(dayStart(lo));
  if (hi && dayStart(date) > dayStart(hi)) return new Date(dayStart(hi));
  return date;
};

/** Suma meses recortando el día al último del mes destino (31/01 + 1 mes → 28/02). */
const addMonthsClamped = (d: Date, months: number): Date => {
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
};

const addDays = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

/**
 * Día a enfocar en la grilla tras una tecla (patrón WAI-ARIA date picker dialog):
 * flechas ±1/±7 días, Home/End inicio y fin de la semana (que arranca en `weekStartsOn`, lunes por
 * omisión), PageUp/PageDown ±1 mes y con Shift ±1 año. Devuelve `undefined` si la tecla no navega.
 * El caller cambia de mes si el resultado cae fuera del visible. Las flechas son lógicas: en RTL el
 * caller las pasa por `logicalArrowKey` antes.
 */
export const moveCalendarFocus = (
  from: Date,
  e: { key: string; shiftKey?: boolean | undefined },
  weekStartsOn: KapiWeekday = DEFAULT_WEEK_START
): Date | undefined => {
  switch (e.key) {
    case "ArrowRight":
      return addDays(from, 1);
    case "ArrowLeft":
      return addDays(from, -1);
    case "ArrowDown":
      return addDays(from, 7);
    case "ArrowUp":
      return addDays(from, -7);
    case "Home":
      return addDays(from, -weekPosition(from, weekStartsOn));
    case "End":
      return addDays(from, 6 - weekPosition(from, weekStartsOn));
    case "PageUp":
      return addMonthsClamped(from, e.shiftKey ? -12 : -1);
    case "PageDown":
      return addMonthsClamped(from, e.shiftKey ? 12 : 1);
    default:
      return undefined;
  }
};

/**
 * Grilla de 6 semanas (42 celdas) del mes, con semana que arranca en `weekStartsOn`
 * (0 = domingo … 6 = sábado; lunes por omisión).
 */
export const buildDays = (
  year: number,
  month: number,
  weekStartsOn: KapiWeekday = DEFAULT_WEEK_START
): CalendarCell[] => {
  const startWd = weekPosition(new Date(year, month, 1), weekStartsOn);
  const inMonth = new Date(year, month + 1, 0).getDate();
  const prev = new Date(year, month, 0).getDate();
  const cells: CalendarCell[] = [];
  for (let i = startWd - 1; i >= 0; i -= 1)
    cells.push({ day: prev - i, out: true, date: new Date(year, month - 1, prev - i) });
  for (let d = 1; d <= inMonth; d += 1) cells.push({ day: d, out: false, date: new Date(year, month, d) });
  for (let d = 1; cells.length < 42; d += 1)
    cells.push({ day: d, out: true, date: new Date(year, month + 1, d) });
  return cells;
};

/** Parte de una fecha escrita: día, mes o año. */
export type KapiDatePart = "d" | "m" | "y";

/** Cómo se escribe una fecha en el campo: orden de las partes, separador y texto de ejemplo. */
export type KapiDatePattern = {
  /** Orden de día, mes y año. */
  order: readonly [KapiDatePart, KapiDatePart, KapiDatePart];
  /** Lo que va entre las partes (`/`, `.`, `-`…). */
  separator: string;
  /** Molde para el placeholder (`dd/mm/aaaa`). */
  placeholder: string;
};

/** El de siempre: `dd/mm/aaaa`. Es el de castellano y el que se usa sin locale. */
export const DEFAULT_DATE_PATTERN: KapiDatePattern = {
  order: ["d", "m", "y"],
  separator: "/",
  placeholder: "dd/mm/aaaa"
};

/** Marcas de dirección que `Intl` mete en los separadores de los locales RTL (árabe, persa…). */
const BIDI_MARKS = /[\u200e\u200f\u061c]/g;
/** Idiomas que dicen «año» (`aaaa`); el resto, `yyyy`. */
const YEAR_A = /^(es|pt|gl)\b/i;
const PART_SIZE: Record<KapiDatePart, number> = { d: 2, m: 2, y: 4 };

/**
 * Patrón de fecha del locale, leído de `Intl.DateTimeFormat#formatToParts` (orden de las partes y
 * primer separador, sin marcas de dirección). Sin locale, con uno inválido o con uno que no da las
 * tres partes, el de siempre (`dd/mm/aaaa`). Los dígitos se escriben siempre latinos (0-9).
 */
export const datePatternFor = (locale: string | undefined): KapiDatePattern => {
  if (!locale) return DEFAULT_DATE_PATTERN;
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      calendar: "gregory",
      numberingSystem: "latn"
    }).formatToParts(new Date(2001, 10, 22));
  } catch {
    return DEFAULT_DATE_PATTERN;
  }
  const order = parts
    .map((p) => (p.type === "day" ? "d" : p.type === "month" ? "m" : p.type === "year" ? "y" : null))
    .filter((p): p is KapiDatePart => p !== null);
  if (order.length !== 3 || new Set(order).size !== 3) return DEFAULT_DATE_PATTERN;
  const separator = (parts.find((p) => p.type === "literal")?.value ?? "").replace(BIDI_MARKS, "") || "/";
  const year = YEAR_A.test(locale) ? "aaaa" : "yyyy";
  const mold = { d: "dd", m: "mm", y: year };
  const pattern: KapiDatePattern = {
    order: order as unknown as KapiDatePattern["order"],
    separator,
    placeholder: order.map((p) => mold[p]).join(separator)
  };
  // El de castellano es el mismo objeto de siempre (igualdad por valor en tests y memo).
  return pattern.placeholder === DEFAULT_DATE_PATTERN.placeholder ? DEFAULT_DATE_PATTERN : pattern;
};

/** Fecha según el modo: `dd/mm/aaaa` (o el patrón del locale), `hh:mm` o las dos. Vacío si no hay fecha. */
export const formatValue = (
  d: Date | null | undefined,
  mode: KapiDatePickerMode,
  pattern: KapiDatePattern = DEFAULT_DATE_PATTERN
): string => {
  if (!d) return "";
  const part = { d: pad(d.getDate()), m: pad(d.getMonth() + 1), y: String(d.getFullYear()) };
  const ds = hasCalendar(mode) ? pattern.order.map((p) => part[p]).join(pattern.separator) : "";
  const ts = hasTime(mode) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
  return [ds, ts].filter(Boolean).join(" ");
};

/**
 * Valor para formularios nativos, como lo serializan los inputs nativos: `yyyy-mm-dd` (date),
 * `hh:mm` (time) o `yyyy-mm-ddThh:mm` (datetime-local), en hora local. Vacío si no hay fecha.
 */
export const formDateValue = (d: Date | null | undefined, mode: KapiDatePickerMode): string => {
  if (!d) return "";
  const ds = `${String(d.getFullYear()).padStart(4, "0")}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ts = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (mode === "time") return ts;
  return mode === "datetime" ? `${ds}T${ts}` : ds;
};

/**
 * La hora mientras se escribe. Con separador, cada lado conserva lo suyo; sin él, los dígitos van de a dos.
 * Una hora de una cifra se completa al escribir su separador, o sola si no puede ser otra cosa: ninguna
 * empieza con 3 o más («930» es 09:30).
 */
const maskTime = (raw: string): string => {
  const text = raw.replace(/^[^\d:]+/, "");
  const split = /^(\d{0,2})\D+(\d*)/.exec(text);
  if (split) {
    const [hours, minutes] = [split[1]!, split[2]!.slice(0, 2)];
    // «9:30» de una vez (pegado, o borrando el cero) queda como está: completarlo no dejaría borrar.
    return `${minutes === "" && hours !== "" ? pad(Number(hours)) : hours}:${minutes}`;
  }
  const digits = text.replace(/\D/g, "");
  const tt = (/^[3-9]/.test(digits) ? `0${digits}` : digits).slice(0, 4);
  return tt.length > 2 || (tt.length === 2 && digits.length === 1) ? `${tt.slice(0, 2)}:${tt.slice(2)}` : tt;
};

/**
 * Máscara de teclado: se queda con los dígitos y los reparte en `dd/mm/aaaa hh:mm` (o en el orden y
 * con el separador del patrón: `mm/dd/yyyy`, `yyyy/mm/dd`…).
 */
export const maskInput = (
  raw: string,
  mode: KapiDatePickerMode,
  pattern: KapiDatePattern = DEFAULT_DATE_PATTERN
): string => {
  const digits = (raw || "").replace(/\D/g, "");
  let out: string;
  if (hasCalendar(mode)) {
    const dd = digits.slice(0, 8);
    out = "";
    let at = 0;
    pattern.order.forEach((p, i) => {
      if (i > 0 && dd.length <= at) return;
      out += `${i > 0 ? pattern.separator : ""}${dd.slice(at, at + PART_SIZE[p])}`;
      at += PART_SIZE[p];
    });
    if (hasTime(mode)) {
      const time = maskTime((raw || "").replace(/^(?:\D*\d){0,8}/, ""));
      if (digits.length >= 8 && time) out += ` ${time}`;
    }
  } else {
    out = maskTime(raw || "");
  }
  return out;
};

/**
 * Un `Invalid Date` (p. ej. `new Date("")` de un dato vacío) vale como sin fecha: devuelve `null` en
 * su lugar y cualquier otro valor tal cual (misma identidad).
 */
export const validDateOrNull = <D extends Date | null | undefined>(date: D): D | null =>
  date && Number.isNaN(date.getTime()) ? null : date;

/** Regex de la fecha escrita con el patrón: `(\d{1,2})\/(\d{1,2})\/(\d{2,4})` para `dd/mm/aaaa`. */
const datePartsRegex = (pattern: KapiDatePattern): RegExp => {
  const group = { d: "(\\d{1,2})", m: "(\\d{1,2})", y: "(\\d{2,4})" };
  const sep = pattern.separator.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  return new RegExp(pattern.order.map((p) => group[p]).join(sep));
};

/**
 * Parsea el texto tipeado.
 * - `null`: texto vacío (borrar).
 * - `undefined`: texto inválido.
 * - `Date`: valor válido. En "time" parte de `current` (o `now`) y pisa sólo la hora.
 * Años de 2 dígitos se interpretan como 20xx; uno de 3 es inválido (a medio escribir). Rechaza fechas que desbordan
 * (31/02) y horas fuera de rango (25:00) en vez de normalizarlas en silencio.
 */
export const parseText = (
  str: string,
  mode: KapiDatePickerMode,
  current: Date | null = null,
  now: Date = new Date(),
  pattern: KapiDatePattern = DEFAULT_DATE_PATTERN
): Date | null | undefined => {
  const s = (str || "").trim();
  if (!s) return null;
  const showCal = hasCalendar(mode);
  const showTime = hasTime(mode);
  const dm = s.match(datePartsRegex(pattern));
  const tm = s.match(/(\d{1,2}):(\d{2})/);

  let base: Date;
  if (showCal) {
    if (!dm) return undefined;
    const raw = { d: "", m: "", y: "" };
    pattern.order.forEach((p, i) => {
      raw[p] = dm[i + 1]!;
    });
    // Un año de 3 dígitos es un año a medio escribir (`12/05/202`), no el año 202.
    if (raw.y.length === 3) return undefined;
    const y = Number(raw.y.length === 2 ? `20${raw.y}` : raw.y);
    const m = Number(raw.m) - 1;
    const day = Number(raw.d);
    base = new Date(y, m, day);
    if (Number.isNaN(base.getTime()) || base.getMonth() !== m || base.getDate() !== day) return undefined;
  } else {
    base = new Date(current ?? now);
  }

  if (showTime) {
    if (!tm) {
      // La fecha sola vale (a las 00:00); con una hora a medio escribir detrás, no.
      if (!dm || /\d/.test(s.slice(dm.index! + dm[0].length))) return undefined;
    } else {
      const hh = Number(tm[1]);
      const mm = Number(tm[2]);
      if (hh > 23 || mm > 59) return undefined;
      base.setHours(hh, mm);
    }
  }
  return base;
};

/** Cara de `KapiDatePicker`/`KapiDateRangePicker`: campo de formulario o chip de una fila de filtros. */
export type KapiDatePickerVariant = "field" | "chip";

/**
 * ¿El picker se dibuja como chip? `variant` decide; sin ella, lo infieren `icon` y `chipLabel`, que
 * son props que sólo tienen sentido en un chip.
 *
 * Hasta la 0.26.0 un `label` suelto también armaba el chip, y además era su rótulo. Las dos cosas
 * eran la misma regla vieja y se fueron juntas: `label` es la etiqueta del `KapiField` y `chipLabel`
 * el rótulo del chip, cada prop hace UNA cosa. Si querías un chip con prefijo, ahora se escribe
 * `chipLabel` (o `variant="chip"`, que es explícito y no depende de qué otras props pasaste).
 */
export const pickerIsChip = ({
  variant,
  icon,
  chipLabel
}: {
  variant?: KapiDatePickerVariant | undefined;
  icon?: unknown;
  chipLabel?: string | undefined;
}): boolean => (variant === undefined ? Boolean(icon) || Boolean(chipLabel) : variant === "chip");
