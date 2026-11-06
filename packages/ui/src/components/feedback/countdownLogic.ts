/** Pure time math for KapiCountdown. No DOM, no clock access: `now` is always injected. */
import { withLabels } from "../labelsLogic";
import type { KapiTone } from "../tone";

export type KapiCountdownTarget = Date | string | number;

/** Coarse state of a deadline, derived from the remaining milliseconds. */
export type KapiCountdownBucket = "far" | "near" | "overdue";

/** Badge color roles a bucket can map to (the full `KapiTone`). */
export type KapiCountdownTone = KapiTone;

export type KapiCountdownToneMap = Record<KapiCountdownBucket, KapiCountdownTone>;

export type CountdownBreakdown = {
  /** True when the target is now or in the past (remaining <= 0). */
  overdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** A deadline within this window is "near" unless overridden. */
export const DEFAULT_NEAR_MS = DAY_MS;

export const DEFAULT_TONES: KapiCountdownToneMap = {
  far: "info",
  near: "warning",
  overdue: "danger"
};

/** Target to epoch milliseconds. Returns `NaN` for anything unparseable. */
export const parseTarget = (to: KapiCountdownTarget): number => {
  if (to instanceof Date) return to.getTime();
  if (typeof to === "number") return Number.isFinite(to) ? to : NaN;
  if (typeof to === "string" && to.trim() !== "") return new Date(to).getTime();
  return NaN;
};

/** Milliseconds left until `target` (negative once passed). `NaN` for an invalid target. */
export const remainingMs = (target: KapiCountdownTarget, now: number): number => parseTarget(target) - now;

/**
 * Splits a duration into d/h/m/s. Uses the absolute value (the sign only sets `overdue`)
 * and floors, so partial seconds never round a deadline up.
 */
export const breakdown = (ms: number): CountdownBreakdown => {
  const safe = Number.isFinite(ms) ? ms : 0;
  const abs = Math.floor(Math.abs(safe) / SECOND_MS) * SECOND_MS;
  return {
    overdue: safe <= 0,
    days: Math.floor(abs / DAY_MS),
    hours: Math.floor((abs % DAY_MS) / HOUR_MS),
    minutes: Math.floor((abs % HOUR_MS) / MINUTE_MS),
    seconds: Math.floor((abs % MINUTE_MS) / SECOND_MS)
  };
};

/** Which bucket a remaining time falls in. `nearMs` itself is still "near"; <= 0 is overdue. */
export const bucketFor = (ms: number, nearMs: number = DEFAULT_NEAR_MS): KapiCountdownBucket => {
  if (!Number.isFinite(ms) || ms <= 0) return "overdue";
  return ms <= nearMs ? "near" : "far";
};

/** Merges a partial tone override over the defaults. */
export const resolveTones = (tones?: Partial<KapiCountdownToneMap>): KapiCountdownToneMap => ({
  ...DEFAULT_TONES,
  ...tones
});

const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Ticking clock label: `HH:MM:SS`, prefixed by `Nd ` when a day or more remains. Zero when overdue. */
export const formatClock = (ms: number): string => {
  const b = breakdown(ms);
  if (b.overdue) return "00:00:00";
  const clock = `${pad2(b.hours)}:${pad2(b.minutes)}:${pad2(b.seconds)}`;
  return b.days > 0 ? `${b.days}d ${clock}` : clock;
};

/** Forms of one unit keyed by `Intl.PluralRules` category; `other` is the fallback. */
export type KapiCountdownUnitForms = { one: string; other: string } & Partial<
  Record<Intl.LDMLPluralRule, string>
>;

/** Locale used for plural rules when none is given (matches the Spanish default copy). */
export const DEFAULT_COUNTDOWN_LOCALE = "es";

const pluralRulesCache = new Map<string, Intl.PluralRules>();

/** Cached `Intl.PluralRules`; an invalid locale falls back to `es` instead of throwing. */
const pluralRules = (locale: string): Intl.PluralRules => {
  let rules = pluralRulesCache.get(locale);
  if (!rules) {
    try {
      rules = new Intl.PluralRules(locale);
    } catch {
      rules = new Intl.PluralRules(DEFAULT_COUNTDOWN_LOCALE);
    }
    pluralRulesCache.set(locale, rules);
  }
  return rules;
};

type CountdownUnit = "day" | "hour" | "minute" | "second";

/**
 * `KapiCountdownLabels` with every key present. `Required<>` alone keeps the `| undefined` the optional
 * keys carry for `exactOptionalPropertyTypes`, so it is stripped here.
 */
type FullCountdownLabels = {
  [K in keyof KapiCountdownLabels]-?: Exclude<KapiCountdownLabels[K], undefined>;
};

/** Every key filled: optional keys of `labels` fall back to the Spanish defaults. */
const fullLabels = (labels: KapiCountdownLabels): FullCountdownLabels =>
  labels === DEFAULT_COUNTDOWN_LABELS
    ? DEFAULT_COUNTDOWN_LABELS
    : withLabels(DEFAULT_COUNTDOWN_LABELS, labels);

/**
 * "N unit" with the plural form picked by `Intl.PluralRules`. The default (Spanish) forms always use
 * `es` rules, whatever `locale` says: a host that set a locale without localizing the units must not
 * get Spanish words with another language's plural rules ("21 segundo" under `ru`).
 */
const plural = (n: number, unit: CountdownUnit, labels: FullCountdownLabels, locale: string): string => {
  const forms = labels[unit];
  const rulesLocale = forms === DEFAULT_COUNTDOWN_LABELS[unit] ? DEFAULT_COUNTDOWN_LOCALE : locale;
  return `${n} ${forms[pluralRules(rulesLocale).select(n)] ?? forms.other}`;
};

/**
 * Human duration using the two most significant units: "3 días y 4 horas",
 * "5 minutos y 2 segundos", "7 segundos". Zero gives "0 segundos". Unit words and the
 * conjunction come from `labels` (missing keys use the Spanish defaults); the plural form is picked
 * with `Intl.PluralRules(locale)`, or `es` for the default Spanish unit words.
 */
export const formatDuration = (
  ms: number,
  labels: KapiCountdownLabels = DEFAULT_LABELS,
  locale: string = DEFAULT_COUNTDOWN_LOCALE
): string => {
  const b = breakdown(ms);
  const l = fullLabels(labels);
  const unit = (n: number, name: CountdownUnit) => plural(n, name, l, locale);
  const parts: string[] = [];
  if (b.days > 0) {
    parts.push(unit(b.days, "day"));
    if (b.hours > 0) parts.push(unit(b.hours, "hour"));
  } else if (b.hours > 0) {
    parts.push(unit(b.hours, "hour"));
    if (b.minutes > 0) parts.push(unit(b.minutes, "minute"));
  } else if (b.minutes > 0) {
    parts.push(unit(b.minutes, "minute"));
    if (b.seconds > 0) parts.push(unit(b.seconds, "second"));
  } else {
    parts.push(unit(b.seconds, "second"));
  }
  return parts.join(` ${l.conjunction} `);
};

export type KapiCountdownLabels = {
  /** Chip text once the deadline passed (shown alone when exactly zero). */
  overdue: string;
  /** Prefix of the overdue elapsed time, e.g. "Venció hace". */
  overduePrefix: string;
  /** Prefix of the tooltip while running, e.g. "Faltan". */
  remainingPrefix: string;
  // Optional (added later): a missing key uses the Spanish default.
  day?: KapiCountdownUnitForms | undefined;
  hour?: KapiCountdownUnitForms | undefined;
  minute?: KapiCountdownUnitForms | undefined;
  second?: KapiCountdownUnitForms | undefined;
  /** Joins the two units, e.g. "y" in "3 días y 4 horas". */
  conjunction?: string | undefined;
  /** Remaining time under one second, e.g. "menos de 1 segundo". */
  lessThanSecond?: string | undefined;
};

export const DEFAULT_COUNTDOWN_LABELS: FullCountdownLabels = {
  overdue: "Vencido",
  overduePrefix: "Venció hace",
  remainingPrefix: "Faltan",
  day: { one: "día", other: "días" },
  hour: { one: "hora", other: "horas" },
  minute: { one: "minuto", other: "minutos" },
  second: { one: "segundo", other: "segundos" },
  conjunction: "y",
  lessThanSecond: "menos de 1 segundo"
};

/** Alias kept for existing imports. */
export const DEFAULT_LABELS = DEFAULT_COUNTDOWN_LABELS;

/** Short chip text: the ticking clock while running, "Vencido" once the deadline passed. */
export const chipText = (ms: number, labels: KapiCountdownLabels = DEFAULT_LABELS): string =>
  bucketFor(ms) === "overdue" ? labels.overdue : formatClock(ms);

/** Full sentence for the tooltip / accessible name. */
export const describe = (
  ms: number,
  labels: KapiCountdownLabels = DEFAULT_LABELS,
  locale: string = DEFAULT_COUNTDOWN_LOCALE
): string => {
  if (!Number.isFinite(ms)) return "";
  if (ms <= 0) {
    // Less than one whole second past: treat as "just now" instead of "hace 0 segundos".
    return Math.floor(Math.abs(ms) / SECOND_MS) === 0
      ? labels.overdue
      : `${labels.overduePrefix} ${formatDuration(ms, labels, locale)}`;
  }
  const rest =
    ms < SECOND_MS
      ? (labels.lessThanSecond ?? DEFAULT_COUNTDOWN_LABELS.lessThanSecond)
      : formatDuration(ms, labels, locale);
  return `${labels.remainingPrefix} ${rest}`;
};
