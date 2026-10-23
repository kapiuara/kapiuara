import { formatValue, maskInput, parseText, sameDay } from "./datePickerLogic";

/* Rango de fechas (KapiuaraDateRangePicker). Lógica pura; reutiliza la de KapiuaraDatePicker. */

export type KapiuaraDateRange = { from: Date | null; to: Date | null };

export const EMPTY_RANGE: KapiuaraDateRange = { from: null, to: null };

/** Separador visible entre las dos fechas. */
export const RANGE_SEPARATOR = " – ";

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Ordena dos fechas (por día) para que la primera no sea posterior. */
const ordered = (a: Date, b: Date): [Date, Date] => (startOfDay(a) <= startOfDay(b) ? [a, b] : [b, a]);

/** Rango con las dos puntas. */
export const isCompleteRange = (range: KapiuaraDateRange): boolean => !!range.from && !!range.to;

/** Mismo rango, comparando por día. */
export const sameRange = (a: KapiuaraDateRange, b: KapiuaraDateRange): boolean =>
  (a.from ? sameDay(a.from, b.from) : !b.from) && (a.to ? sameDay(a.to, b.to) : !b.to);

/**
 * Click en un día del calendario: el primero arranca el rango, el segundo lo cierra (ordenando las
 * puntas). Con un rango ya completo, el click empieza uno nuevo.
 */
export const pickRangeDay = (range: KapiuaraDateRange, day: Date): KapiuaraDateRange => {
  const picked = startOfDay(day);
  if (!range.from || range.to) return { from: picked, to: null };
  const [from, to] = ordered(range.from, picked);
  return { from: startOfDay(from), to: startOfDay(to) };
};

export type RangeDayState = "start" | "end" | "in" | "single" | null;

/**
 * Cómo se pinta un día: extremo inicial/final, intermedio, rango de un día o nada. Con sólo el inicio
 * elegido, `hover` previsualiza el rango hacia el día bajo el puntero (en cualquier dirección).
 */
export const rangeDayState = (day: Date, range: KapiuaraDateRange, hover?: Date | null): RangeDayState => {
  if (!range.from) return null;
  const end = range.to ?? hover ?? null;
  if (!end) return sameDay(day, range.from) ? "single" : null;
  const [lo, hi] = ordered(range.from, end);
  if (sameDay(lo, hi)) return sameDay(day, lo) ? "single" : null;
  if (sameDay(day, lo)) return "start";
  if (sameDay(day, hi)) return "end";
  const t = startOfDay(day).getTime();
  return t > startOfDay(lo).getTime() && t < startOfDay(hi).getTime() ? "in" : null;
};

/** `dd/mm/aaaa – dd/mm/aaaa`; con sólo el inicio, la primera fecha; vacío sin nada. */
export const formatRange = (range: KapiuaraDateRange): string =>
  [formatValue(range.from, "date"), formatValue(range.to, "date")].filter(Boolean).join(RANGE_SEPARATOR);

/** Máscara de teclado: 16 dígitos repartidos en `dd/mm/aaaa – dd/mm/aaaa`. */
export const maskRangeInput = (raw: string): string => {
  const digits = (raw || "").replace(/\D/g, "").slice(0, 16);
  const first = maskInput(digits.slice(0, 8), "date");
  const second = maskInput(digits.slice(8), "date");
  return second ? `${first}${RANGE_SEPARATOR}${second}` : first;
};

/**
 * Parsea el texto tipeado. `null`: vacío (borrar). `undefined`: incompleto o inválido (el caller
 * restaura el último rango válido). Si las fechas vienen invertidas, las ordena.
 */
export const parseRangeText = (text: string): KapiuaraDateRange | null | undefined => {
  const s = (text || "").trim();
  if (!s) return null;
  const parts = s.split(/\s*[–-]\s*/);
  if (parts.length !== 2) return undefined;
  const a = parseText(parts[0]!, "date");
  const b = parseText(parts[1]!, "date");
  if (!a || !b) return undefined;
  const [from, to] = ordered(a, b);
  return { from, to };
};
