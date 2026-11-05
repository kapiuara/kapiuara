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
};

export const DEFAULT_CALENDAR_LABELS: KapiCalendarLabels = {
  openPicker: "Abrir selector",
  prevMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  clear: "Borrar",
  today: "Hoy",
  months: MESES,
  weekdays: WEEKDAYS,
  weekdayNames: WEEKDAY_NAMES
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
  e: { key: string; shiftKey?: boolean },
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

/** `dd/mm/aaaa`, `hh:mm` o `dd/mm/aaaa hh:mm` según el modo. Vacío si no hay fecha. */
export const formatValue = (d: Date | null | undefined, mode: KapiDatePickerMode): string => {
  if (!d) return "";
  const ds = hasCalendar(mode) ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : "";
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

/** Máscara de teclado: se queda con los dígitos y los reparte en `dd/mm/aaaa hh:mm`. */
export const maskInput = (raw: string, mode: KapiDatePickerMode): string => {
  const digits = (raw || "").replace(/\D/g, "");
  let out: string;
  if (hasCalendar(mode)) {
    const dd = digits.slice(0, 8);
    out = dd.slice(0, 2);
    if (dd.length > 2) out += `/${dd.slice(2, 4)}`;
    if (dd.length > 4) out += `/${dd.slice(4, 8)}`;
    if (hasTime(mode)) {
      const tt = digits.slice(8, 12);
      if (tt.length) out += ` ${tt.slice(0, 2)}`;
      if (tt.length > 2) out += `:${tt.slice(2, 4)}`;
    }
  } else {
    const tt = digits.slice(0, 4);
    out = tt.slice(0, 2);
    if (tt.length > 2) out += `:${tt.slice(2, 4)}`;
  }
  return out;
};

/**
 * Parsea el texto tipeado.
 * - `null`: texto vacío (borrar).
 * - `undefined`: texto inválido (el caller restaura el último valor válido).
 * - `Date`: valor válido. En "time" parte de `current` (o `now`) y pisa sólo la hora.
 * Años de 2 dígitos se interpretan como 20xx. Rechaza fechas que desbordan
 * (31/02) y horas fuera de rango (25:00) en vez de normalizarlas en silencio.
 */
export const parseText = (
  str: string,
  mode: KapiDatePickerMode,
  current: Date | null = null,
  now: Date = new Date()
): Date | null | undefined => {
  const s = (str || "").trim();
  if (!s) return null;
  const showCal = hasCalendar(mode);
  const showTime = hasTime(mode);
  const dm = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  const tm = s.match(/(\d{1,2}):(\d{2})/);

  let base: Date;
  if (showCal) {
    if (!dm) return undefined;
    const y = Number(dm[3]!.length === 2 ? `20${dm[3]}` : dm[3]);
    const m = Number(dm[2]) - 1;
    const day = Number(dm[1]);
    base = new Date(y, m, day);
    if (Number.isNaN(base.getTime()) || base.getMonth() !== m || base.getDate() !== day) return undefined;
  } else {
    base = new Date(current ?? now);
  }

  if (showTime) {
    if (!tm) {
      if (!showCal) return undefined;
    } else {
      const hh = Number(tm[1]);
      const mm = Number(tm[2]);
      if (hh > 23 || mm > 59) return undefined;
      base.setHours(hh, mm);
    }
  }
  return base;
};
