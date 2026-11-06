/* Máscaras argentinas (DNI, CUIT, moneda es-AR). Lógica pura: el componente sólo orquesta el DOM. */

export const DNI_MAX_DIGITS = 8;
export const CUIT_DIGITS = 11;
/** Tope de dígitos enteros en moneda (dentro de `Number.MAX_SAFE_INTEGER` con centavos). */
export const CURRENCY_MAX_INT_DIGITS = 13;
export const CURRENCY_PREFIX = "$ ";

const CUIT_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

/** Sólo los dígitos, cortados en `max`. */
export const onlyDigits = (raw: string, max = Number.POSITIVE_INFINITY): string =>
  (raw || "").replace(/\D/g, "").slice(0, max);

/** Puntos de miles: `1234567` → `1.234.567`. */
const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** DNI: `12.345.678` (7 dígitos: `1.234.567`). Agrupa mientras se tipea. */
export const formatDni = (raw: string): string => groupThousands(onlyDigits(raw, DNI_MAX_DIGITS));

/** CUIT/CUIL: `20-12345678-9`. Agrega los guiones mientras se tipea. */
export const formatCuit = (raw: string): string => {
  const d = onlyDigits(raw, CUIT_DIGITS);
  return [d.slice(0, 2), d.slice(2, 10), d.slice(10)].filter(Boolean).join("-");
};

/**
 * Dígito verificador de CUIT/CUIL (módulo 11) para los 10 primeros dígitos.
 * `null` si no hay 10 dígitos o si el resto da 10 (no existe dígito válido).
 */
export const cuitCheckDigit = (first10: string): number | null => {
  const d = onlyDigits(first10);
  if (d.length !== 10) return null;
  const sum = CUIT_WEIGHTS.reduce((acc, w, i) => acc + w * Number(d[i]), 0);
  const r = 11 - (sum % 11);
  if (r === 11) return 0;
  if (r === 10) return null;
  return r;
};

/** CUIT/CUIL completo (11 dígitos, con o sin guiones) y con el dígito verificador correcto. */
export const isValidCuit = (raw: string): boolean => {
  const d = onlyDigits(raw);
  if (d.length !== CUIT_DIGITS) return false;
  const check = cuitCheckDigit(d.slice(0, 10));
  return check !== null && check === Number(d[10]);
};

/** Separa entero y decimales: dígitos + la primera coma; puntos y demás se ignoran (son miles). */
const splitCurrency = (raw: string): { int: string; dec: string; comma: boolean } => {
  let int = "";
  let dec = "";
  let comma = false;
  for (const ch of raw || "") {
    if (ch === ",") comma = true;
    else if (ch >= "0" && ch <= "9") {
      if (comma) dec += ch;
      else int += ch;
    }
  }
  return { int, dec, comma };
};

/** Importe negativo: un `-` antes del primer dígito o coma (`-$ 1.500,00`, como lo escribe `formatCurrency`). */
const isNegativeCurrency = (raw: string): boolean => /^[^\d,]*-/.test(raw || "");

/**
 * Máscara de moneda mientras se tipea: `$ 1.234,5`. Coma decimal (como mucho 2 decimales), puntos de
 * miles automáticos, sin ceros a la izquierda. Un `-` inicial se conserva (`-$ 1.234,5`); en cualquier
 * otro lugar se ignora. Sin dígitos ni coma → vacío (o el `-` solo, a la espera del importe).
 */
export const maskCurrencyInput = (raw: string): string => {
  const { int, dec, comma } = splitCurrency(raw);
  const sign = isNegativeCurrency(raw) ? "-" : "";
  if (!int && !comma) return sign;
  const cleanInt = (int.replace(/^0+(?=\d)/, "") || "0").slice(0, CURRENCY_MAX_INT_DIGITS);
  return `${sign}${CURRENCY_PREFIX}${groupThousands(cleanInt)}${comma ? `,${dec.slice(0, 2)}` : ""}`;
};

/** Lee un importe es-AR (`$ 1.234,56`, `-$ 1.234,56`). Sin dígitos → `null`. */
export const parseCurrency = (text: string): number | null => {
  const { int, dec } = splitCurrency(text);
  if (!int && !dec) return null;
  const amount = Number(`${int.slice(0, CURRENCY_MAX_INT_DIGITS) || "0"}.${dec.slice(0, 2) || "0"}`);
  return isNegativeCurrency(text) && amount !== 0 ? -amount : amount;
};

/** Importe es-AR con dos decimales: `$ 1.234,56`. Redondea a centavos. Sin valor → vacío. */
export const formatCurrency = (value: number | null | undefined): string => {
  if (value == null || !Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  // `Number("2.675e2")` evita el error de punto flotante de `2.675 * 100`.
  const shifted = Number(`${abs}e2`);
  const cents = Math.round(Number.isFinite(shifted) ? shifted : abs * 100);
  const int = String(Math.floor(cents / 100));
  const dec = String(cents % 100).padStart(2, "0");
  return `${value < 0 && cents > 0 ? "-" : ""}${CURRENCY_PREFIX}${groupThousands(int)},${dec}`;
};

const isSignificant = (ch: string) => ch === "," || (ch >= "0" && ch <= "9");

/** Cuántos caracteres significativos (dígitos y coma) hay antes del cursor. */
export const countSignificant = (text: string, caret: number): number =>
  [...text.slice(0, Math.max(0, caret))].filter(isSignificant).length;

/**
 * Posición del cursor en el texto formateado: justo después del n-ésimo significativo. Con `n = 0`,
 * antes del primero (después del prefijo); si no alcanzan, al final.
 */
export const caretForSignificant = (formatted: string, n: number): number => {
  if (n <= 0) {
    const first = [...formatted].findIndex(isSignificant);
    return first === -1 ? formatted.length : first;
  }
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (isSignificant(formatted[i]!)) {
      seen += 1;
      if (seen === n) return i + 1;
    }
  }
  return formatted.length;
};
