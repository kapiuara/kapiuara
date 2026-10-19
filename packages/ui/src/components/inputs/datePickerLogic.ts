// Lógica pura del CapyDatePicker (sin React ni DOM): formato, máscara de teclado,
// parseo y armado de la grilla del calendario. Es lo que se testea.

export type CapyDatePickerTipo = "fecha" | "hora" | "datetime";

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

/** Textos de los calendarios (`CapyDatePicker`, `CapyDateRangePicker`); se pisan con `labels`. */
export type CapyCalendarLabels = {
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
};

export const DEFAULT_CALENDAR_LABELS: CapyCalendarLabels = {
  openPicker: "Abrir selector",
  prevMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  clear: "Borrar",
  today: "Hoy",
  months: MESES,
  weekdays: WEEKDAYS
};

/** Título del mes visible: "octubre 2026". */
export const monthTitle = (view: Date, months: ReadonlyArray<string> = MESES): string =>
  `${months[view.getMonth()] ?? ""} ${view.getFullYear()}`;

export const pad = (n: number): string => String(n).padStart(2, "0");

export const hasCalendar = (tipo: CapyDatePickerTipo): boolean => tipo === "fecha" || tipo === "datetime";
export const hasTime = (tipo: CapyDatePickerTipo): boolean => tipo === "hora" || tipo === "datetime";

export const sameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Grilla de 6 semanas (42 celdas) del mes, con semana que arranca en lunes. */
export const buildDays = (year: number, month: number): CalendarCell[] => {
  const startWd = (new Date(year, month, 1).getDay() + 6) % 7;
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

/** `dd/mm/aaaa`, `hh:mm` o `dd/mm/aaaa hh:mm` según el tipo. Vacío si no hay fecha. */
export const formatValue = (d: Date | null | undefined, tipo: CapyDatePickerTipo): string => {
  if (!d) return "";
  const ds = hasCalendar(tipo) ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : "";
  const ts = hasTime(tipo) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
  return [ds, ts].filter(Boolean).join(" ");
};

/** Máscara de teclado: se queda con los dígitos y los reparte en `dd/mm/aaaa hh:mm`. */
export const maskInput = (raw: string, tipo: CapyDatePickerTipo): string => {
  const digits = (raw || "").replace(/\D/g, "");
  let out: string;
  if (hasCalendar(tipo)) {
    const dd = digits.slice(0, 8);
    out = dd.slice(0, 2);
    if (dd.length > 2) out += `/${dd.slice(2, 4)}`;
    if (dd.length > 4) out += `/${dd.slice(4, 8)}`;
    if (hasTime(tipo)) {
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
 * - `Date`: valor válido. En "hora" parte de `current` (o `now`) y pisa sólo la hora.
 * Años de 2 dígitos se interpretan como 20xx. Rechaza fechas que desbordan
 * (31/02) y horas fuera de rango (25:00) en vez de normalizarlas en silencio.
 */
export const parseText = (
  str: string,
  tipo: CapyDatePickerTipo,
  current: Date | null = null,
  now: Date = new Date()
): Date | null | undefined => {
  const s = (str || "").trim();
  if (!s) return null;
  const showCal = hasCalendar(tipo);
  const showTime = hasTime(tipo);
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
