import { resolveFormatLocale } from "../locale/localeLogic";
import { clampNumber, parseTypedNumber } from "./numberStepLogic";

/** Decimals of a typed amount when the component does not say otherwise. */
export const DEFAULT_AMOUNT_DECIMALS = 2;

/**
 * Decimals cap of `decimals: "auto"`. Past it a typed text is rounded: a double holds 15–17
 * significant digits, so more decimals than this would only show binary noise.
 */
export const AUTO_AMOUNT_MAX_DECIMALS = 10;

/** A fixed count of decimals, or `"auto"`: the ones the amount has, up to `AUTO_AMOUNT_MAX_DECIMALS`. */
export type AmountDecimals = number | "auto";

/** How a typed text is read. */
export type AmountParseOptions = {
  /** Decimals kept (the rest is rounded). `0` reads integers; `"auto"` keeps what was typed. Default 2. */
  decimals?: AmountDecimals | undefined;
  /** Whether a leading `-` makes the amount negative. Off, the sign is ignored. */
  allowNegative?: boolean | undefined;
  /**
   * Locale whose thousands separator is trusted: with `decimals: "auto"`, that separator followed
   * by exactly three digits is a thousands group (`15.000` → 15000 in Spanish). Undefined or
   * invalid falls back to the library default (`es`).
   */
  locale?: string | undefined;
};

/** How an amount is written. */
export type AmountFormatOptions = {
  /** Fixed decimals shown; `"auto"` shows only the ones the amount has, without padding zeros. Default 2. */
  decimals?: AmountDecimals | undefined;
  /** Locale for the separators; undefined or invalid falls back to the library default (`es`). */
  locale?: string | undefined;
};

/** Optional bounds of an amount. */
export type AmountBounds = { min?: number | undefined; max?: number | undefined };

// `Intl` accepts up to 20 fraction digits everywhere; anything else falls back to the default.
// With `"auto"` this is the cap; `minDecimals` says how many of them are always written.
const safeDecimals = (decimals: AmountDecimals | undefined): number =>
  decimals === "auto"
    ? AUTO_AMOUNT_MAX_DECIMALS
    : decimals === undefined || !Number.isFinite(decimals)
      ? DEFAULT_AMOUNT_DECIMALS
      : Math.min(20, Math.max(0, Math.trunc(decimals)));

/** Decimals written even when they are zeros: all of them for a fixed count, none for `"auto"`. */
const minDecimals = (decimals: AmountDecimals | undefined): number =>
  decimals === "auto" ? 0 : safeDecimals(decimals);

// Some locales write the sign as U+2212; a pasted amount may bring it.
const MINUS_SIGN = /\u2212/g;

/**
 * Rounds to `decimals` without the binary noise of `value * 10 ** n` (`1.005 * 100` is
 * 100.49999999999999): the shift is done on the decimal text, like `formatCurrency` in `maskLogic`.
 * A number too large to shift (exponent notation) is returned as is.
 */
export const roundAmount = (value: number, decimals: AmountDecimals = DEFAULT_AMOUNT_DECIMALS): number => {
  const d = safeDecimals(decimals);
  const shifted = Number(`${Math.abs(value)}e${d}`);
  const rounded = Number(`${Math.round(shifted)}e-${d}`);
  if (!Number.isFinite(rounded)) return value;
  // `rounded || 0` keeps `-0` out of the value.
  return value < 0 ? -rounded || 0 : rounded;
};

/**
 * The text a person may leave in the field: digits, `.`, `,` and, when negatives are allowed, a
 * leading `-`. Everything else (spaces, a pasted currency sign, letters) is dropped.
 */
export const sanitizeAmountText = (
  text: string,
  { allowNegative = false }: Pick<AmountParseOptions, "allowNegative"> = {}
): string => {
  const kept = text.replace(MINUS_SIGN, "-").replace(/[^\d.,-]/g, "");
  const negative = allowNegative && kept.startsWith("-");
  return `${negative ? "-" : ""}${kept.replace(/-/g, "")}`;
};

/** Parte entera con miles bien formados y un solo tipo de separador: `1.234.567` o `1,234,567`. */
const THOUSANDS_GROUPS = /^\d{1,3}(?:(?:\.\d{3})+|(?:,\d{3})+)$/;

/**
 * Which of `.` / `,` is the decimal separator of `body` (digits and separators only): `null` when
 * every separator is a thousands separator, `undefined` when the text cannot be an amount.
 *
 * - Both present: the one that comes last is the decimal (`1.234,56` and `1,234.56`); it must be alone.
 * - One kind, repeated: thousands (`1.234.567`).
 * - One kind, once: the decimal (`12,5`, `12.5`), except when it is followed by exactly three
 *   digits after a 1–3 digit group and fewer than three decimals are kept: `1.234` cannot be a
 *   decimal part then, so it is the pasted thousands form.
 */
const decimalSeparatorOf = (body: string, decimals: number, group: string): "." | "," | null | undefined => {
  const lastDot = body.lastIndexOf(".");
  const lastComma = body.lastIndexOf(",");
  if (lastDot === -1 && lastComma === -1) return null;
  const sep = lastDot > lastComma ? "." : ",";
  const first = body.indexOf(sep);
  const last = Math.max(lastDot, lastComma);
  if (lastDot !== -1 && lastComma !== -1) return first === last ? sep : undefined;
  if (first !== last) return null;
  // Con menos de tres decimales `1.234` no puede ser una parte decimal. Con más (o `"auto"`) sí
  // podría, y decide el locale: su separador de miles seguido de tres cifras es un grupo de miles
  // (`15.000` en español es quince mil), el otro separador es el decimal (`1,234`).
  const grouped =
    (decimals < 3 || sep === group) &&
    /^[1-9]\d{0,2}$/.test(body.slice(0, last)) &&
    body.length - last - 1 === 3;
  return grouped ? null : sep;
};

/**
 * Reads what a person typed or pasted as an amount.
 *
 * Returns the number (rounded to `decimals`), `null` for an empty text, and `undefined` when the
 * text is not a number yet (a lone `-` or `,`, or something that is not an amount): the caller
 * keeps its value. Accepts a decimal comma or a decimal point and ignores thousands separators,
 * spaces and currency signs.
 */
export const parseTypedAmount = (
  text: string,
  { decimals, allowNegative = false, locale }: AmountParseOptions = {}
): number | null | undefined => {
  if (text.trim() === "") return null;
  const d = safeDecimals(decimals);
  const clean = sanitizeAmountText(text, { allowNegative: true });
  const body = clean.replace("-", "");
  if (!/\d/.test(body)) return undefined;
  // Sólo `"auto"` consulta el locale: con decimales fijos la regla de siempre no cambia.
  const sep = decimalSeparatorOf(body, d, decimals === "auto" ? groupSeparatorOf(locale) : "");
  if (sep === undefined) return undefined;
  const cut = sep === null ? body.length : body.lastIndexOf(sep);
  const whole = body.slice(0, cut);
  // Un separador en la parte entera sólo vale como miles si los grupos SON de miles (`1.234.567`).
  // `1234,,50` (una coma que rebota) o `1,2,3` no lo son: leerlos como miles multiplicaba el importe
  // sin aviso. No es un número todavía, y quien llama conserva el valor que tenía.
  if (/[.,]/.test(whole) && !THOUSANDS_GROUPS.test(whole)) return undefined;
  const int = whole.replace(/[.,]/g, "");
  const dec = body.slice(cut + 1);
  const parsed = parseTypedNumber(`${int || "0"}.${dec || "0"}`);
  if (parsed === null) return undefined;
  const rounded = roundAmount(parsed, d);
  return allowNegative && clean.startsWith("-") && rounded !== 0 ? -rounded : rounded;
};

const formatters = new Map<string, Intl.NumberFormat>();
const formatterFor = (locale: string | undefined, decimals: number, fixed: number, grouped: boolean) => {
  const resolved = resolveFormatLocale(locale);
  const key = `${resolved}|${decimals}|${fixed}|${grouped}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(resolved, {
      // Latin digits always: the field has to read back what it wrote.
      numberingSystem: "latn",
      minimumFractionDigits: grouped ? fixed : 0,
      maximumFractionDigits: decimals,
      // "always": Spanish does not group four digits by default (`1234,56`), and an amount does.
      useGrouping: grouped ? "always" : false
    });
    formatters.set(key, f);
  }
  return f;
};

const groupSeparators = new Map<string, string>();
/** El separador de miles del locale (`.` en español, `,` en inglés; otros escriben un espacio). */
function groupSeparatorOf(locale: string | undefined): string {
  const resolved = resolveFormatLocale(locale);
  let group = groupSeparators.get(resolved);
  if (group === undefined) {
    const parts = formatterFor(locale, 0, 0, true).formatToParts(1234567);
    group = parts.find((part) => part.type === "group")?.value ?? "";
    groupSeparators.set(resolved, group);
  }
  return group;
}

/**
 * The amount as it is shown at rest: thousands separators and `decimals` fixed decimals with the
 * locale's separators (`1234.5` → `1.234,50` in Spanish; `1.234,5` with `decimals: "auto"`). `null`,
 * `NaN` or infinite → "".
 */
export const formatAmount = (
  value: number | null | undefined,
  { decimals, locale }: AmountFormatOptions = {}
): string => {
  if (value == null || !Number.isFinite(value)) return "";
  const d = safeDecimals(decimals);
  return formatterFor(locale, d, minDecimals(decimals), true).format(roundAmount(value, d));
};

/**
 * The amount as it is edited: no thousands separators, the locale's decimal separator and only the
 * decimals it has (`1234.5` → `1234,5`). Always something `parseTypedAmount` reads back.
 */
export const editableAmount = (
  value: number | null | undefined,
  { decimals, locale }: AmountFormatOptions = {}
): string => {
  if (value == null || !Number.isFinite(value)) return "";
  const d = safeDecimals(decimals);
  return sanitizeAmountText(formatterFor(locale, d, 0, false).format(roundAmount(value, d)), {
    allowNegative: true
  });
};

/** Clamps to the optional bounds (same rule as the stepper's `clampNumber`). */
export const clampAmount = (value: number, { min, max }: AmountBounds = {}): number =>
  clampNumber(value, { min, max });
