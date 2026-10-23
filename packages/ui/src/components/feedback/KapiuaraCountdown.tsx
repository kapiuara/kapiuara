import { useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { KapiuaraBadge, type KapiuaraBadgeSize, type KapiuaraBadgeTone } from "../display/KapiuaraBadge";
import { KapiuaraTooltip } from "../overlays/KapiuaraTooltip";
import { useKapiuaraLocale, useLabels } from "../locale/KapiuaraLocaleProvider";
import {
  DEFAULT_COUNTDOWN_LABELS,
  DEFAULT_COUNTDOWN_LOCALE,
  DEFAULT_NEAR_MS,
  bucketFor,
  chipText,
  describe,
  parseTarget,
  resolveTones,
  type KapiuaraCountdownLabels,
  type KapiuaraCountdownTarget,
  type KapiuaraCountdownToneMap
} from "./countdownLogic";
import "./feedback.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Native attributes (`id`, `style`, `data-*`…) go to the chip; `role="timer"` and its label (from `detail`) are owned. */
export type KapiuaraCountdownProps = Omit<
  HTMLAttributes<HTMLSpanElement>,
  "prefix" | "children" | "role" | "aria-label"
> & {
  /** Deadline: Date, ISO string or epoch milliseconds. */
  to: KapiuaraCountdownTarget;
  /** Text before the clock while running (e.g. "Cierra en"). Hidden once overdue. */
  prefix?: ReactNode;
  /** Tone per state; unspecified keys keep the defaults (far=info, near=warning, overdue=danger). */
  tones?: Partial<KapiuaraCountdownToneMap>;
  /** Remaining time at or below which the state becomes "near". Default: 24 h. */
  nearThresholdMs?: number;
  /** Tooltip text. Defaults to a sentence like "Faltan 2 horas". */
  detail?: string;
  /** Override the Spanish copy (unit words keyed by `Intl.PluralRules` category). */
  labels?: KapiuaraLabelsOverride<KapiuaraCountdownLabels> | undefined;
  /** Tamaño del badge: `sm` · `md`. */
  size?: KapiuaraBadgeSize;
  /** Estilo del badge: `subtle` (fondo suave) o `solid` (color pleno). */
  badgeTone?: KapiuaraBadgeTone;
};

/** Live countdown chip: ticks every second and changes color as the deadline approaches. */
export function KapiuaraCountdown({
  to,
  prefix,
  tones,
  nearThresholdMs = DEFAULT_NEAR_MS,
  detail,
  labels,
  size = "md",
  badgeTone = "subtle",
  className,
  ...rest
}: KapiuaraCountdownProps) {
  const [now, setNow] = useState(() => Date.now());
  const copy = useLabels("countdown", DEFAULT_COUNTDOWN_LABELS, labels);
  // Plural rules follow the provider locale; without one, `es` (the default copy's language).
  const locale = useKapiuaraLocale() ?? DEFAULT_COUNTDOWN_LOCALE;

  useEffect(() => {
    // Effects never run on the server, so the timer is SSR-safe by construction.
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [to]);

  const target = parseTarget(to);
  if (!Number.isFinite(target)) return null;

  const ms = target - now;
  const bucket = bucketFor(ms, nearThresholdMs);
  const variant = resolveTones(tones)[bucket];
  const title = detail ?? describe(ms, copy, locale);
  const showPrefix = prefix && bucket !== "overdue";

  return (
    <KapiuaraTooltip label={title}>
      <KapiuaraBadge
        {...rest}
        variant={variant}
        tone={badgeTone}
        size={size}
        className={["kapiuara-countdown", className].filter(Boolean).join(" ")}
        data-state={bucket}
        role="timer"
        aria-label={title}
        suppressHydrationWarning
      >
        {showPrefix && <span className="kapiuara-countdown__prefix">{prefix}</span>}
        <span className="kapiuara-countdown__time">{chipText(ms, copy)}</span>
      </KapiuaraBadge>
    </KapiuaraTooltip>
  );
}
