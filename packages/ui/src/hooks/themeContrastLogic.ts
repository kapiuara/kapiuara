// Contrast report for a resolved token map (`checkThemeContrast`). Pure. CI only runs axe's
// `color-contrast` on the two themes the repo ships, so a user theme has no coverage at all: this
// is how the library says "this pair is below 4.5:1" at runtime.
import { contrastRatio, parseColor } from "./colorLogic";

/** One text-on-background pair that falls below the threshold. */
export type KapiThemeContrastFailure = {
  /** Token that carries the text, e.g. `--kapi-muted`. */
  foreground: string;
  /** Token behind it, e.g. `--kapi-card`. */
  background: string;
  /** Measured WCAG contrast ratio, 1 to 21. */
  ratio: number;
  /** The minimum it had to reach. */
  threshold: number;
};

/** Options of `checkThemeContrast`. */
export type KapiThemeContrastOptions = {
  /** Minimum ratio a pair must reach. @default 4.5 */
  threshold?: number | undefined;
};

const DEFAULT_THRESHOLD = 4.5;

const SURFACES = ["--kapi-bg", "--kapi-card", "--kapi-surface", "--kapi-soft"] as const;
const INK = ["--kapi-ink", "--kapi-ink-2", "--kapi-ink-3", "--kapi-muted", "--kapi-muted-2"] as const;
const STATES = ["primary", "success", "info", "warning", "danger"] as const;

/* Text-on-background pairs, as [foreground, background]. Shared by every theme. */
const PAIRS: readonly (readonly [string, string])[] = [
  // The ink ramp on every surface that carries text.
  ...INK.flatMap((ink) => SURFACES.map((surface) => [ink, surface] as const)),
  // A state color used as text, on the page surfaces and on its own tinted background.
  ...STATES.flatMap((state) => [
    [`--kapi-${state}`, "--kapi-card"] as const,
    [`--kapi-${state}`, "--kapi-bg"] as const,
    ...(state === "primary" ? [] : ([[`--kapi-${state}`, `--kapi-${state}-bg`]] as const))
  ]),
  // The ink that sits on a SOLID color.
  ...[...STATES, "neutral"].map((state) => [`--kapi-${state}-fg`, `--kapi-${state}`] as const),
  // The ink that sits on the TINT. `primary` is the only family with an ink of its own, which is
  // why it is the one excluded from the rule above: on `--kapi-primary-bg` the text is
  // `--kapi-primary-ink`, not `--kapi-primary`. Without this line that pair went unmeasured — the
  // same pair Material 3 cannot get wrong because it names it `onPrimaryContainer`. It passes on
  // the shipped themes (5.6:1), so what this closes is a custom accent breaking it in silence.
  ["--kapi-primary-ink", "--kapi-primary-bg"],
  ["--kapi-neutral", "--kapi-card"],
  ["--kapi-tip-fg", "--kapi-tip-bg"]
];

/**
 * Measures the text pairs of a RESOLVED token map and returns those under `threshold` (4.5:1 by
 * default), worst first. A pair is skipped when either token is missing or isn't a plain color
 * (hex or `rgb()`): values that are still `color-mix()` or `var()` can't be measured here, so
 * resolve them first (e.g. from `getComputedStyle`) to include them. Alpha is ignored.
 */
export const checkThemeContrast = (
  tokens: Readonly<Partial<Record<string, string>>>,
  options: KapiThemeContrastOptions = {}
): KapiThemeContrastFailure[] => {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  const failures: KapiThemeContrastFailure[] = [];
  for (const [foreground, background] of PAIRS) {
    const fg = parseColor(tokens[foreground] ?? "");
    const bg = parseColor(tokens[background] ?? "");
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio < threshold) failures.push({ foreground, background, ratio, threshold });
  }
  return failures.sort((a, b) => a.ratio - b.ratio);
};
