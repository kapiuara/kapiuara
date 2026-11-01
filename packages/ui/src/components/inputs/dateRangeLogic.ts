import { formatValue, maskInput, parseText, sameDay } from "./datePickerLogic";

/* Rango de fechas (KapiDateRangePicker). Lógica pura; reutiliza la de KapiDatePicker. */

export type KapiDateRange = { from: Date | null; to: Date | null };

export const EMPTY_RANGE: KapiDateRange = { from: null, to: null };

/** Separador visible entre las dos fechas. */
export const RANGE_SEPARATOR = " – ";

/* Punta abierta (opt-in, prop `openEnded`): el separador se muestra IGUAL con una sola fecha, y de
   qué lado queda es lo que dice cuál es la punta abierta. Es el mismo texto en los dos sentidos —lo
   que se muestra es lo que se puede tipear—, así que el campo nunca queda con una fecha suelta que
   parece a medio llenar. */
const OPEN_END_SUFFIX = RANGE_SEPARATOR.trimEnd();
const OPEN_START_PREFIX = RANGE_SEPARATOR.trimStart();
const SEPARATOR_ONLY = RANGE_SEPARATOR.trim();

const digitsOf = (text: string): string => text.replace(/\D/g, "");

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Ordena dos fechas (por día) para que la primera no sea posterior. */
const ordered = (a: Date, b: Date): [Date, Date] => (startOfDay(a) <= startOfDay(b) ? [a, b] : [b, a]);

/** Rango con las dos puntas. */
export const isCompleteRange = (range: KapiDateRange): boolean => !!range.from && !!range.to;

/** Mismo rango, comparando por día. */
export const sameRange = (a: KapiDateRange, b: KapiDateRange): boolean =>
  (a.from ? sameDay(a.from, b.from) : !b.from) && (a.to ? sameDay(a.to, b.to) : !b.to);

/**
 * Click en un día del calendario: el primero arranca el rango, el segundo lo cierra (ordenando las
 * puntas). Con un rango ya completo, el click empieza uno nuevo. Con `openEnded` y un `hasta`
 * abierto vigente, en cambio, el click completa el `desde` en vez de empezar de cero: el estado
 * "sólo hasta" existe sólo con la opción encendida, y descartarlo perdería lo que el usuario eligió.
 */
export const pickRangeDay = (range: KapiDateRange, day: Date, openEnded = false): KapiDateRange => {
  const picked = startOfDay(day);
  if (openEnded && !range.from && range.to) {
    const [from, to] = ordered(picked, range.to);
    return { from: startOfDay(from), to: startOfDay(to) };
  }
  if (!range.from || range.to) return { from: picked, to: null };
  const [from, to] = ordered(range.from, picked);
  return { from: startOfDay(from), to: startOfDay(to) };
};

/**
 * El único día elegido del borrador: la punta que se puede confirmar dejando la otra abierta.
 * `null` con las dos puntas o con ninguna, que es cuando no hay nada que dejar abierto.
 */
export const openEndedDay = (range: KapiDateRange): Date | null => {
  if (!!range.from === !!range.to) return null;
  return range.from ?? range.to ?? null;
};

export type RangeDayState = "start" | "end" | "in" | "single" | null;

/**
 * Cómo se pinta un día: extremo inicial/final, intermedio, rango de un día o nada. Con sólo el inicio
 * elegido, `hover` previsualiza el rango hacia el día bajo el puntero (en cualquier dirección).
 */
export const rangeDayState = (day: Date, range: KapiDateRange, hover?: Date | null): RangeDayState => {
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

/**
 * `dd/mm/aaaa – dd/mm/aaaa`; con sólo una punta, esa fecha sola; vacío sin nada. Con `openEnded`
 * una punta sola se muestra CON el separador (`10/03/2026 –`, `– 10/03/2026`): deja ver que la otra
 * está abierta a propósito, en vez de parecer un rango a medio llenar.
 */
export const formatRange = (range: KapiDateRange, openEnded = false): string => {
  const from = formatValue(range.from, "date");
  const to = formatValue(range.to, "date");
  if (from && to) return `${from}${RANGE_SEPARATOR}${to}`;
  if (openEnded && from) return `${from}${OPEN_END_SUFFIX}`;
  if (openEnded && to) return `${OPEN_START_PREFIX}${to}`;
  return from || to;
};

/**
 * Máscara de teclado: 16 dígitos repartidos en `dd/mm/aaaa – dd/mm/aaaa`. Con `openEnded` el guion
 * pasa a ser dato y no ruido —de qué lado está dice qué punta se está escribiendo—, así que cada
 * lado se enmascara por separado; sin guion se reparten los 16 dígitos como siempre, así tipear
 * derecho sigue armando el rango completo sin tocar una tecla nueva.
 */
export const maskRangeInput = (raw: string, openEnded = false): string => {
  const text = raw || "";
  const at = openEnded ? text.search(/[–-]/) : -1;
  if (at >= 0) {
    const left = maskInput(digitsOf(text.slice(0, at)).slice(0, 8), "date");
    const right = maskInput(digitsOf(text.slice(at + 1)).slice(0, 8), "date");
    if (left && right) return `${left}${RANGE_SEPARATOR}${right}`;
    if (left) return `${left}${OPEN_END_SUFFIX}`;
    if (right) return `${OPEN_START_PREFIX}${right}`;
    return SEPARATOR_ONLY;
  }
  const digits = digitsOf(text).slice(0, 16);
  const first = maskInput(digits.slice(0, 8), "date");
  const second = maskInput(digits.slice(8), "date");
  return second ? `${first}${RANGE_SEPARATOR}${second}` : first;
};

/**
 * Parsea el texto tipeado. `null`: vacío (borrar). `undefined`: incompleto o inválido (el caller
 * restaura el último rango válido). Si las fechas vienen invertidas, las ordena. Con `openEnded`
 * acepta además una sola punta, pero sólo con el separador escrito: `10/03/2026 –` es "sólo desde"
 * y `– 10/03/2026` es "sólo hasta". Una fecha sin separador sigue siendo borrador, porque sola no
 * dice qué punta es; el separador solo también, porque vaciar el campo es la forma de no filtrar.
 */
export const parseRangeText = (text: string, openEnded = false): KapiDateRange | null | undefined => {
  const s = (text || "").trim();
  if (!s) return null;
  const parts = s.split(/\s*[–-]\s*/);
  if (parts.length !== 2) return undefined;
  // `parseText` distingue vacío (`null`) de impresentable (`undefined`): el vacío es la punta que se
  // dejó abierta, el impresentable (`31/02/2026`, `1`) sigue siendo un borrador que se restaura.
  const a = parseText(parts[0]!, "date");
  const b = parseText(parts[1]!, "date");
  if (a && b) {
    const [from, to] = ordered(a, b);
    return { from, to };
  }
  if (!openEnded || a === undefined || b === undefined) return undefined;
  if (a) return { from: a, to: null };
  if (b) return { from: null, to: b };
  return undefined;
};
