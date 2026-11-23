import { useEffect, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { KapiBadge, type KapiBadgeAppearance, type KapiBadgeSize } from "../display/KapiBadge";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import {
  DEFAULT_COUNTDOWN_LABELS,
  DEFAULT_COUNTDOWN_LOCALE,
  DEFAULT_NEAR_MS,
  bucketFor,
  chipText,
  describe,
  parseTarget,
  resolveTones,
  type KapiCountdownLabels,
  type KapiCountdownTarget,
  type KapiCountdownToneMap
} from "./countdownLogic";
import "./feedback.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { COUNTDOWN_SLOTS } from "./countdownSlots";

/** Partes de `KapiCountdown` que acepta `classNames` (`root`, `prefix`, `time`). */
export type KapiCountdownClassNames = KapiClassNames<"countdown">;

/** Native attributes (`id`, `style`, `data-*`…) go to the chip; `role="timer"` and its label (from `detail`) are owned. */
export type KapiCountdownProps = Omit<
  HTMLAttributes<HTMLSpanElement>,
  "prefix" | "children" | "role" | "aria-label"
> & {
  /** Ref al `<span>` raíz de la cuenta regresiva. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Clases por parte (`root`, `prefix`, `time`). Se suman a las propias. */
  classNames?: KapiCountdownClassNames | undefined;
  /** Deadline: Date, ISO string or epoch milliseconds. */
  to: KapiCountdownTarget;
  /** Text before the clock while running (e.g. "Cierra en"). Hidden once overdue. */
  prefix?: ReactNode;
  /** Tone per state; unspecified keys keep the defaults (far=info, near=warning, overdue=danger). */
  tones?: Partial<KapiCountdownToneMap> | undefined;
  /** Remaining time at or below which the state becomes "near". Default: 24 h. */
  nearThresholdMs?: number | undefined;
  /** Tooltip text. Defaults to a sentence like "Faltan 2 horas". */
  detail?: string | undefined;
  /**
   * Fija el "ahora" en lugar de leer el reloj, y **apaga el tick**. Es la misma convención que el
   * resto de lo que muestra tiempo relativo en el sistema: sin esto, un test y una captura miden
   * algo distinto en cada corrida y la baseline se mueve sola.
   */
  now?: number | undefined;
  /** Override the Spanish copy (unit words keyed by `Intl.PluralRules` category). */
  labels?: KapiLabelsOverride<KapiCountdownLabels> | undefined;
  /** Tamaño del badge: `sm` · `md`. */
  size?: KapiBadgeSize | undefined;
  /** Forma del badge: `subtle` (fondo suave) o `solid` (color pleno). @default "subtle" */
  badgeVariant?: KapiBadgeAppearance | undefined;
  /** Nombre anterior de `badgeVariant`, deprecado. @deprecated Usar `badgeVariant` (mismos valores). */
  badgeTone?: KapiBadgeAppearance | undefined;
};

/** Live countdown chip: ticks every second and changes color as the deadline approaches. */
export function KapiCountdown({
  to,
  prefix,
  tones,
  nearThresholdMs = DEFAULT_NEAR_MS,
  detail,
  now: nowProp,
  labels,
  size = "md",
  badgeVariant,
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- alias deprecado, se mantiene hasta 1.0
  badgeTone,
  className,
  classNames,
  ...rest
}: KapiCountdownProps) {
  const [tick, setNow] = useState(() => Date.now());
  // Con `now` el reloj lo pone el consumidor y el componente no toca `Date.now()`.
  const now = nowProp ?? tick;
  const copy = useLabels("countdown", DEFAULT_COUNTDOWN_LABELS, labels);
  // Plural rules follow the provider locale; without one, `es` (the default copy's language).
  const locale = useKapiLocale() ?? DEFAULT_COUNTDOWN_LOCALE;

  useEffect(() => {
    // Con el reloj fijado no hay nada que actualizar: un intervalo corriendo igual sería un
    // re-render por segundo que no cambia nada de lo que se ve.
    if (nowProp !== undefined) return undefined;
    // Effects never run on the server, so the timer is SSR-safe by construction.
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [to, nowProp]);

  const target = parseTarget(to);
  if (!Number.isFinite(target)) return null;

  const ms = target - now;
  const bucket = bucketFor(ms, nearThresholdMs);
  const tone = resolveTones(tones)[bucket];
  const title = detail ?? describe(ms, copy, locale);
  const showPrefix = prefix && bucket !== "overdue";

  return (
    <KapiTooltip label={title}>
      <KapiBadge
        {...rest}
        tone={tone}
        variant={badgeVariant ?? badgeTone ?? "subtle"}
        size={size}
        {...slot(COUNTDOWN_SLOTS, "root", classNames, className)}
        data-state={bucket}
        role="timer"
        aria-label={title}
        suppressHydrationWarning
      >
        {showPrefix && <span {...slot(COUNTDOWN_SLOTS, "prefix", classNames)}>{prefix}</span>}
        <span {...slot(COUNTDOWN_SLOTS, "time", classNames)}>{chipText(ms, copy)}</span>
      </KapiBadge>
    </KapiTooltip>
  );
}
