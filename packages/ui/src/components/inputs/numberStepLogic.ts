export type StepBounds = { min?: number | undefined; max?: number | undefined; step?: number | undefined };

const decimals = (n: number): number => {
  const s = String(n);
  const exp = /e-(\d+)$/i.exec(s);
  if (exp) {
    const mantissa = s.slice(0, exp.index);
    const dotM = mantissa.indexOf(".");
    return (dotM === -1 ? 0 : mantissa.length - dotM - 1) + Number(exp[1]);
  }
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
};

/**
 * Lo que una persona puede tipear en un contador: signo opcional, dígitos y una parte decimal.
 *
 * Existe porque el campo es `type="text"` (necesita mostrar la coma y un borrador a medio escribir)
 * y `Number()` acepta mucho más que eso: `Number("0x1F")` es 31, `Number("0b101")` es 5,
 * `Number("Infinity")` es `Infinity` y `Number("1e99")` es 1e+99. Antes sólo se descartaba `NaN`,
 * así que esos cuatro entraban como valores válidos a un contador de enteros.
 */
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** El texto como número decimal finito, o `null` si no lo es. La coma vale como separador. */
export const parseTypedNumber = (text: string): number | null => {
  const t = text.trim().replace(",", ".");
  if (!DECIMAL.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/**
 * Ajusta al escalón más cercano, contando desde `min` (o desde 0 si no hay).
 *
 * Los botones y las flechas siempre caen en la grilla; lo tipeado no caía, así que con `step={1}`
 * un `2.5` escrito a mano se quedaba en 2.5 y el contador mostraba un valor que sus propios
 * botones no podían producir. Un `step` que no sea un número finito positivo no ajusta nada.
 */
export const snapToStep = (value: number, { min, step = 1 }: StepBounds = {}): number => {
  if (!Number.isFinite(step) || step <= 0) return value;
  const base = min ?? 0;
  const precision = Math.max(decimals(step), decimals(base));
  // El cociente se normaliza antes de redondear: `(0.35 - 0) / 0.1` da 3.4999999999999996 en
  // IEEE 754, así que `Math.round` lo baja a 3 y 0,35 caía en 0,3 en vez de 0,4. Es el mismo
  // ruido que `stepValue` ya corrige con `toFixed` al sumar escalones.
  const cociente = Math.round(Number(((value - base) / step).toFixed(10)));
  return Number((base + cociente * step).toFixed(precision));
};

/** Clamp to optional bounds. */
export const clampNumber = (value: number, { min, max }: StepBounds = {}): number => {
  let v = value;
  if (min !== undefined && v < min) v = min;
  if (max !== undefined && v > max) v = max;
  return v;
};

/**
 * Move `value` by `delta` steps (-1 / +1, or any multiple) and clamp to bounds.
 * Rounds to the step's precision so 0.1 + 0.2 style noise never reaches the UI.
 */
export const stepValue = (value: number, delta: number, { min, max, step = 1 }: StepBounds = {}): number => {
  const base = Number.isFinite(value) ? value : (min ?? 0);
  const next = base + delta * step;
  const precision = Math.max(decimals(step), decimals(base));
  return clampNumber(Number(next.toFixed(precision)), { min, max });
};

export const canDecrement = (value: number, { min }: StepBounds = {}): boolean =>
  min === undefined || value > min;

export const canIncrement = (value: number, { max }: StepBounds = {}): boolean =>
  max === undefined || value < max;

/**
 * Lo que confirma el texto tipeado al salir del campo o con Enter: un número ajustado al escalón;
 * `null` si quedó vacío y el contador admite vacío (`allowEmpty`); y si no es un número decimal
 * (`abc`, `0x1F`, o vacío sin `allowEmpty`), el valor que ya tenía.
 */
export const typedCommitValue = (
  draft: string,
  current: number | null,
  bounds: StepBounds,
  allowEmpty: boolean
): number | null => {
  if (allowEmpty && draft.trim() === "") return null;
  const parsed = parseTypedNumber(draft);
  return parsed === null ? current : snapToStep(parsed, bounds);
};

/** Desde dónde arranca un contador vacío al tocar − / + o las flechas: el 0, acotado a los límites. */
export const startValue = (bounds: StepBounds): number => clampNumber(0, bounds);
