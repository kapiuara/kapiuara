/** Pure time math for CapyCountdown. No DOM, no clock access: `now` is always injected. */

export type CountdownTarget = Date | string | number;

/** Coarse state of a deadline, derived from the remaining milliseconds. */
export type CountdownBucket = "far" | "near" | "overdue";

/** Badge color roles a bucket can map to (mirrors CapyBadge variants). */
export type CapyCountdownTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

export type CountdownToneMap = Record<CountdownBucket, CapyCountdownTone>;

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

export const DEFAULT_TONES: CountdownToneMap = {
  far: "info",
  near: "warning",
  overdue: "danger"
};

/** Target to epoch milliseconds. Returns `NaN` for anything unparseable. */
export const parseTarget = (to: CountdownTarget): number => {
  if (to instanceof Date) return to.getTime();
  if (typeof to === "number") return Number.isFinite(to) ? to : NaN;
  if (typeof to === "string" && to.trim() !== "") return new Date(to).getTime();
  return NaN;
};

/** Milliseconds left until `target` (negative once passed). `NaN` for an invalid target. */
export const remainingMs = (target: CountdownTarget, now: number): number => parseTarget(target) - now;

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
export const bucketFor = (ms: number, nearMs: number = DEFAULT_NEAR_MS): CountdownBucket => {
  if (!Number.isFinite(ms) || ms <= 0) return "overdue";
  return ms <= nearMs ? "near" : "far";
};

/** Merges a partial tone override over the defaults. */
export const resolveTones = (tones?: Partial<CountdownToneMap>): CountdownToneMap => ({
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

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * Human duration (Spanish) using the two most significant units:
 * "3 días y 4 horas", "5 minutos y 2 segundos", "7 segundos". Zero gives "0 segundos".
 */
export const formatDuration = (ms: number): string => {
  const b = breakdown(ms);
  const parts: string[] = [];
  if (b.days > 0) {
    parts.push(plural(b.days, "día", "días"));
    if (b.hours > 0) parts.push(plural(b.hours, "hora", "horas"));
  } else if (b.hours > 0) {
    parts.push(plural(b.hours, "hora", "horas"));
    if (b.minutes > 0) parts.push(plural(b.minutes, "minuto", "minutos"));
  } else if (b.minutes > 0) {
    parts.push(plural(b.minutes, "minuto", "minutos"));
    if (b.seconds > 0) parts.push(plural(b.seconds, "segundo", "segundos"));
  } else {
    parts.push(plural(b.seconds, "segundo", "segundos"));
  }
  return parts.join(" y ");
};

export type CountdownLabels = {
  /** Chip text once the deadline passed (shown alone when exactly zero). */
  overdue: string;
  /** Prefix of the overdue elapsed time, e.g. "Venció hace". */
  overduePrefix: string;
  /** Prefix of the tooltip while running, e.g. "Faltan". */
  remainingPrefix: string;
};

export const DEFAULT_LABELS: CountdownLabels = {
  overdue: "Vencido",
  overduePrefix: "Venció hace",
  remainingPrefix: "Faltan"
};

/** Short chip text: the ticking clock while running, "Vencido" once the deadline passed. */
export const chipText = (ms: number, labels: CountdownLabels = DEFAULT_LABELS): string =>
  bucketFor(ms) === "overdue" ? labels.overdue : formatClock(ms);

/** Full sentence for the tooltip / accessible name. */
export const describe = (ms: number, labels: CountdownLabels = DEFAULT_LABELS): string => {
  if (!Number.isFinite(ms)) return "";
  if (ms <= 0) {
    // Less than one whole second past: treat as "just now" instead of "hace 0 segundos".
    return Math.floor(Math.abs(ms) / SECOND_MS) === 0
      ? labels.overdue
      : `${labels.overduePrefix} ${formatDuration(ms)}`;
  }
  return `${labels.remainingPrefix} ${ms < SECOND_MS ? "menos de 1 segundo" : formatDuration(ms)}`;
};
