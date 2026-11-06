// Lógica pura del locale (sin React): el locale de los formatos y el primer día de la semana.

/** Locale de los formatos (fechas, números, tamaños) cuando no hay `KapiLocaleProvider` con `locale`. */
export const DEFAULT_KAPI_LOCALE = "es";

/** Día de la semana con la convención de `Date#getDay`: 0 = domingo, 1 = lunes… 6 = sábado. */
export type KapiWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Primer día de la semana sin locale, o si el runtime no informa el del locale: lunes. */
export const DEFAULT_WEEK_START: KapiWeekday = 1;

const canonical = new Map<string, string>();

/**
 * Locale para `Intl` a partir del del provider: sin valor, `DEFAULT_KAPI_LOCALE`; uno inválido
 * (`Intl` tiraría `RangeError` al formatear) también vuelve al default en vez de romper el render.
 * Cacheado por valor.
 */
export const resolveFormatLocale = (locale: string | undefined): string => {
  if (!locale) return DEFAULT_KAPI_LOCALE;
  let resolved = canonical.get(locale);
  if (resolved === undefined) {
    try {
      resolved = Intl.getCanonicalLocales(locale)[0] ?? DEFAULT_KAPI_LOCALE;
    } catch {
      resolved = DEFAULT_KAPI_LOCALE;
    }
    canonical.set(locale, resolved);
  }
  return resolved;
};

type WeekInfoLocale = Intl.Locale & {
  getWeekInfo?: (() => { firstDay: number }) | undefined;
  weekInfo?: { firstDay: number } | undefined;
};

const weekStarts = new Map<string, KapiWeekday>();

/**
 * Primer día de la semana de `locale` según CLDR (`Intl.Locale#getWeekInfo`, o la propiedad
 * `weekInfo` de los runtimes que la publicaron primero): `en-US` → 0 (domingo), `es` → 1 (lunes),
 * `ar` → 6 (sábado). Sin locale, inválido o sin soporte en el runtime: lunes (`DEFAULT_WEEK_START`).
 */
export const weekStartForLocale = (locale: string | undefined): KapiWeekday => {
  if (!locale) return DEFAULT_WEEK_START;
  let start = weekStarts.get(locale);
  if (start === undefined) {
    start = DEFAULT_WEEK_START;
    try {
      const l = new Intl.Locale(locale) as WeekInfoLocale;
      const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
      // CLDR numera 1 = lunes … 7 = domingo; `% 7` lo lleva a la convención de `getDay`.
      if (typeof first === "number" && first >= 1 && first <= 7) start = (first % 7) as KapiWeekday;
    } catch {
      start = DEFAULT_WEEK_START;
    }
    weekStarts.set(locale, start);
  }
  return start;
};

/** ¿Es un día de la semana válido (entero de 0 a 6)? */
export const isWeekday = (n: unknown): n is KapiWeekday =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 6;
