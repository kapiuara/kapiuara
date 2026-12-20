import {
  DEFAULT_DATE_PATTERN,
  dayInBounds,
  formatValue,
  maskInput,
  parseText,
  sameDay,
  validDateOrNull,
  type KapiDatePattern
} from "./datePickerLogic";

/* Rango de fechas (KapiDateRangePicker). Lógica pura; reutiliza la de KapiDatePicker. */

export type KapiDateRange = { from: Date | null; to: Date | null };

export const EMPTY_RANGE: KapiDateRange = { from: null, to: null };

/** Separador visible entre las dos fechas. */
export const RANGE_SEPARATOR = " – ";

/* PUNTA ABIERTA. Con una sola fecha el separador se muestra igual, y de qué lado queda es lo que
   dice cuál es la punta abierta. Es el mismo texto en los dos sentidos —lo que se muestra es lo que
   se puede tipear—, así que el campo nunca queda con una fecha suelta que parece a medio llenar. */
const OPEN_END_SUFFIX = RANGE_SEPARATOR.trimEnd();
const OPEN_START_PREFIX = RANGE_SEPARATOR.trimStart();
const SEPARATOR_ONLY = RANGE_SEPARATOR.trim();

const digitsOf = (text: string): string => text.replace(/\D/g, "");

/**
 * Lo que separa las dos puntas al tipear: la raya o el guion, salvo que el guion sea el separador
 * de la fecha (`dd-mm-yyyy`); ahí sólo la raya.
 */
const rangeDash = (pattern: KapiDatePattern): RegExp => (pattern.separator.includes("-") ? /–/ : /[–-]/);

/** Placeholder del rango: el molde del patrón a cada lado (`dd/mm/aaaa – dd/mm/aaaa`). */
export const rangePlaceholder = (pattern: KapiDatePattern = DEFAULT_DATE_PATTERN): string =>
  `${pattern.placeholder}${RANGE_SEPARATOR}${pattern.placeholder}`;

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
 * puntas). Con un rango ya completo, el click empieza uno nuevo. Con un `hasta` abierto vigente, en
 * cambio, el click completa el `desde` en vez de empezar de cero: descartarlo perdería la punta que
 * el usuario ya había elegido.
 */
export const pickRangeDay = (range: KapiDateRange, day: Date): KapiDateRange => {
  const picked = startOfDay(day);
  if (!range.from && range.to) {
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
 * `dd/mm/aaaa – dd/mm/aaaa`; vacío sin nada. Una punta sola se muestra CON el separador
 * (`10/03/2026 –`, `– 10/03/2026`): deja ver que la otra está abierta a propósito, en vez de
 * parecer un rango a medio llenar.
 */
export const formatRange = (
  range: KapiDateRange,
  pattern: KapiDatePattern = DEFAULT_DATE_PATTERN
): string => {
  const from = formatValue(range.from, "date", pattern);
  const to = formatValue(range.to, "date", pattern);
  if (from && to) return `${from}${RANGE_SEPARATOR}${to}`;
  if (from) return `${from}${OPEN_END_SUFFIX}`;
  if (to) return `${OPEN_START_PREFIX}${to}`;
  return "";
};

/**
 * Máscara de teclado: 16 dígitos repartidos en `dd/mm/aaaa – dd/mm/aaaa`. El guion es DATO y no
 * ruido —de qué lado está dice qué punta se está escribiendo—, así que cada lado se enmascara por
 * separado; sin guion se reparten los 16 dígitos como siempre, así tipear derecho sigue armando el
 * rango completo sin tocar una tecla nueva.
 */
export const maskRangeInput = (raw: string, pattern: KapiDatePattern = DEFAULT_DATE_PATTERN): string => {
  const text = raw || "";
  const at = text.search(rangeDash(pattern));
  if (at >= 0) {
    const left = maskInput(digitsOf(text.slice(0, at)).slice(0, 8), "date", pattern);
    const right = maskInput(digitsOf(text.slice(at + 1)).slice(0, 8), "date", pattern);
    if (left && right) return `${left}${RANGE_SEPARATOR}${right}`;
    if (left) return `${left}${OPEN_END_SUFFIX}`;
    if (right) return `${OPEN_START_PREFIX}${right}`;
    return SEPARATOR_ONLY;
  }
  const digits = digitsOf(text).slice(0, 16);
  const first = maskInput(digits.slice(0, 8), "date", pattern);
  const second = maskInput(digits.slice(8), "date", pattern);
  return second ? `${first}${RANGE_SEPARATOR}${second}` : first;
};

/** Rango con cada punta inválida (`Invalid Date`) en `null`; el mismo objeto si las dos son válidas. */
export const validRange = (range: KapiDateRange): KapiDateRange => {
  const from = validDateOrNull(range.from);
  const to = validDateOrNull(range.to);
  return from === range.from && to === range.to ? range : { from, to };
};

/** `true` si cada punta presente del rango cae en `[min, max]` (por día); una punta abierta no cuenta. */
export const rangeInBounds = (range: KapiDateRange, min?: Date | null, max?: Date | null): boolean =>
  (!range.from || dayInBounds(range.from, min, max)) && (!range.to || dayInBounds(range.to, min, max));

/**
 * Parsea el texto tipeado. `null`: vacío (borrar). `undefined`: incompleto o inválido (el caller
 * restaura el último rango válido). Si las fechas vienen invertidas, las ordena. Acepta una sola
 * punta, pero sólo con el separador escrito: `10/03/2026 –` es "sólo desde" y `– 10/03/2026` es
 * "sólo hasta". Una fecha sin separador sigue siendo borrador, porque sola no dice qué punta es; el
 * separador solo también, porque vaciar el campo es la forma de no filtrar.
 */
export const parseRangeText = (
  text: string,
  pattern: KapiDatePattern = DEFAULT_DATE_PATTERN
): KapiDateRange | null | undefined => {
  const s = (text || "").trim();
  if (!s) return null;
  const parts = s.split(new RegExp(`\\s*${rangeDash(pattern).source}\\s*`));
  if (parts.length !== 2) return undefined;
  // `parseText` distingue vacío (`null`) de impresentable (`undefined`): el vacío es la punta que se
  // dejó abierta, el impresentable (`31/02/2026`, `1`) sigue siendo un borrador que se restaura.
  const a = parseText(parts[0]!, "date", null, new Date(), pattern);
  const b = parseText(parts[1]!, "date", null, new Date(), pattern);
  if (a && b) {
    const [from, to] = ordered(a, b);
    return { from, to };
  }
  if (a === undefined || b === undefined) return undefined;
  if (a) return { from: a, to: null };
  if (b) return { from: null, to: b };
  return undefined;
};
