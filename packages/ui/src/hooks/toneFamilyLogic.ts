// Semantic colour families an app registers itself (`ucuBlue`, `ember`…), usable wherever `tone`
// is accepted. Pure: no DOM, no React. `KapiTone` stays the closed set the library ships; this is
// the open part, and it is declared as DATA (a colour per scheme), never as CSS.
//
// A family is the same four-slot ramp every built-in state has (`--kapi-success`, `-bg`, `-fg`,
// `-border`), and nothing more, on purpose: it is what a badge, an alert, a button and a text tone
// can all be drawn from. Only `color` is required. The other three are DERIVED with the very rule
// `deriveTheme` uses for `success`/`danger` (`deriveStateRamp`), so an app that sets one colour
// gets a complete, concrete ramp. "Concrete" matters: every value emitted is a hex, never a
// `color-mix()` or a `var()`, so `checkThemeContrast` can measure it.
//
// Light and dark. A family that only knows one scheme is the bug `brandTheme` just had: a colour
// picked for a white card, painted on a dark one. So the scheme the app did not define is ADAPTED
// from the one it did (moved toward white or black until it reads at 4.5:1 on that scheme's card,
// page and its own tint), never copied. What the app defines explicitly is NEVER touched, even if
// it is illegible: that is `checkToneFamilyContrast`'s job to report, not ours to hide.
import { contrastRatio, formatHex, mixColors, parseColor, type KapiRgbColor } from "./colorLogic";
import { checkThemeContrast } from "./themeContrastLogic";
import { baseSurfaces, deriveStateRamp } from "./themeDeriveLogic";

/** The colours of one family in one scheme. Only `color` is required; the rest derive from it. */
export type KapiToneColors = {
  /** The family's colour: the text/icon colour on its own tint and the fill of a solid element. */
  color: string;
  /** Ink that sits ON the solid `color`. Default: white or near-black, whichever reads better. */
  fg?: string | undefined;
  /** Tinted background (a badge, an alert). Default: `color` mixed into the card. */
  bg?: string | undefined;
  /** Border of the tinted background. Default: `color` mixed into the card, stronger than `bg`. */
  border?: string | undefined;
};

/** A family defined per scheme. A scheme left out is adapted from the other, never copied. */
export type KapiToneSchemes = {
  /** The family's colours in the light scheme. */
  light?: KapiToneColors | undefined;
  /** The family's colours in the dark scheme. */
  dark?: KapiToneColors | undefined;
};

/**
 * One family: `{ color }` (the light scheme; dark is adapted from it) or `{ light, dark }` (one or
 * both). The flat form is sugar for `{ light: … }`; mixing it with `light`/`dark` is rejected.
 */
export type KapiToneFamily = KapiToneColors | KapiToneSchemes;

/** The families an app registers, by name. The names become valid values of `tone`. */
export type KapiToneFamilies = Readonly<Record<string, KapiToneFamily>>;

/**
 * Identity helper that keeps the family names as literals, so the app can feed them to the
 * `KapiCustomTones` augmentation and get a type-checked `tone`. Returns what it receives.
 */
export const defineToneFamilies = <const F extends KapiToneFamilies>(families: F): F => families;

/**
 * Names a family cannot take: the six tones, the deprecated alias `error`, the appearance words
 * (`tone="solid"` is a SHAPE in `KapiBadge`) and `auto` (`tone="auto"` is `KapiAvatar`'s colour
 * picked from the name). A family with one of these names could never be read where the word
 * already means something else, so the word wins over the registry and the family is rejected at
 * registration with a reason, instead of half working.
 */
export const RESERVED_TONE_NAMES: ReadonlySet<string> = new Set([
  "neutral",
  "primary",
  "success",
  "info",
  "warning",
  "danger",
  "error",
  "subtle",
  "solid",
  "outline",
  "tonal",
  "ghost",
  "auto"
]);

/**
 * Letters and digits only, starting with a letter. No hyphen on purpose: the slots are suffixes
 * (`--kapi-family-x-bg`), so a family literally named `x-bg` would collide with the `bg` of `x`.
 */
export const TONE_FAMILY_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9]*$/;

/** Why a family was rejected. */
export type KapiToneFamilyProblemReason =
  "reserved-name" | "invalid-name" | "invalid-color" | "no-scheme" | "mixed-form";

/** A family that was not registered, and why. */
export type KapiToneFamilyProblem = {
  /** The name the app gave it. */
  name: string;
  /** What is wrong. */
  reason: KapiToneFamilyProblemReason;
  /** A sentence that says how to fix it. */
  detail: string;
};

type Scheme = "light" | "dark";
type Ramp = { color: string; fg: string; bg: string; border: string };

const WHITE: KapiRgbColor = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: KapiRgbColor = { r: 0, g: 0, b: 0, a: 1 };
const MIN_CONTRAST = 4.5;

const opaque = (color: KapiRgbColor): KapiRgbColor => ({ ...color, a: 1 });

/** Prefix of the custom properties a family emits on the `.kapi` root. */
export const TONE_FAMILY_PREFIX = "--kapi-family-";

const COLOR_SLOTS = ["color", "fg", "bg", "border"] as const;

/** `true` when `colors` is a usable `KapiToneColors`: `color` parses, and so does every slot set. */
const hasValidColors = (colors: unknown): colors is KapiToneColors => {
  if (typeof colors !== "object" || colors === null) return false;
  const record = colors as Record<string, unknown>;
  if (typeof record.color !== "string" || !parseColor(record.color)) return false;
  return COLOR_SLOTS.every((slot) => {
    const value = record[slot];
    return value === undefined || (typeof value === "string" && parseColor(value) !== null);
  });
};

/** The two halves of a family, or the problem that makes it unusable. */
const readSchemes = (
  name: string,
  family: unknown
): { light?: KapiToneColors; dark?: KapiToneColors } | KapiToneFamilyProblem => {
  const problem = (reason: KapiToneFamilyProblemReason, detail: string): KapiToneFamilyProblem => ({
    name,
    reason,
    detail
  });
  if (RESERVED_TONE_NAMES.has(name)) {
    return problem("reserved-name", `"${name}" is a built-in tone or an appearance; pick another name.`);
  }
  if (!TONE_FAMILY_NAME_PATTERN.test(name)) {
    return problem("invalid-name", `"${name}" must be letters and digits, starting with a letter.`);
  }
  if (typeof family !== "object" || family === null) {
    return problem("no-scheme", `"${name}" needs { color } or { light, dark }.`);
  }
  const record = family as Record<string, unknown>;
  const flat = "color" in record;
  const perScheme = "light" in record || "dark" in record;
  if (flat && perScheme) {
    return problem("mixed-form", `"${name}" mixes { color } with light/dark; use one form.`);
  }
  if (!flat && !perScheme) return problem("no-scheme", `"${name}" needs { color } or { light, dark }.`);
  const halves: { light?: KapiToneColors; dark?: KapiToneColors } = {};
  if (flat) {
    if (!hasValidColors(family)) {
      return problem("invalid-color", `"${name}" has a colour that is not a hex or rgb() value.`);
    }
    halves.light = family;
    return halves;
  }
  for (const scheme of ["light", "dark"] as const) {
    const half = record[scheme];
    if (half === undefined) continue;
    if (!hasValidColors(half)) {
      return problem("invalid-color", `"${name}.${scheme}" has a colour that is not a hex or rgb() value.`);
    }
    halves[scheme] = half;
  }
  if (!halves.light && !halves.dark) return problem("no-scheme", `"${name}" defines neither light nor dark.`);
  return halves;
};

/** Moves `color` toward white (dark) or black (light) just far enough to read on `surfaces`. */
const adaptColor = (
  color: KapiRgbColor,
  scheme: Scheme,
  surfaces: { card: KapiRgbColor; bg: KapiRgbColor }
): KapiRgbColor => {
  const target = scheme === "dark" ? WHITE : BLACK;
  let candidate = opaque(color);
  for (let pct = 0; pct <= 100; pct++) {
    candidate = mixColors(target, color, pct);
    const tint = deriveStateRamp(candidate, surfaces.card, scheme === "dark").bg;
    if (
      contrastRatio(candidate, surfaces.card) >= MIN_CONTRAST &&
      contrastRatio(candidate, surfaces.bg) >= MIN_CONTRAST &&
      contrastRatio(candidate, tint) >= MIN_CONTRAST
    ) {
      return candidate;
    }
  }
  return candidate;
};

/** The concrete four-slot ramp of a half, deriving what the app left out. */
const toRamp = (colors: KapiToneColors, scheme: Scheme, card: KapiRgbColor): Ramp => {
  const solid = opaque(parseColor(colors.color) as KapiRgbColor);
  const derived = deriveStateRamp(solid, card, scheme === "dark");
  const pick = (value: string | undefined, fallback: KapiRgbColor): string =>
    formatHex(opaque(value === undefined ? fallback : (parseColor(value) as KapiRgbColor)));
  return {
    color: formatHex(solid),
    fg: pick(colors.fg, derived.fg),
    bg: pick(colors.bg, derived.bg),
    border: pick(colors.border, derived.border)
  };
};

/** The ramp a valid family shows in `scheme`: its own half if it has one, else an adapted one. */
const rampFor = (
  halves: { light?: KapiToneColors; dark?: KapiToneColors },
  scheme: Scheme,
  surfaces: { card: KapiRgbColor; bg: KapiRgbColor }
): Ramp => {
  const own = halves[scheme];
  if (own) return toRamp(own, scheme, surfaces.card);
  const source = (scheme === "dark" ? halves.light : halves.dark) as KapiToneColors;
  const adapted = adaptColor(parseColor(source.color) as KapiRgbColor, scheme, surfaces);
  return toRamp({ color: formatHex(adapted) }, scheme, surfaces.card);
};

/** What `resolveToneFamilies` returns. */
export type ResolvedToneFamilies = {
  /** The custom properties to put on the `.kapi` root, all concrete colours. */
  tokens: Record<string, string>;
  /** The names that were registered (the valid ones). */
  names: string[];
  /** The families that were dropped, in input order. */
  problems: KapiToneFamilyProblem[];
};

/**
 * Resolves the registered families for the scheme that shows. `card` is the EFFECTIVE card colour
 * (a brand may have changed it) and `bg` the page colour (defaults to `card`): the derived tint
 * and the adaptation are measured against them. An invalid family is dropped with a reason, so a
 * typo never becomes a half-registered tone.
 */
export const resolveToneFamilies = (
  families: KapiToneFamilies | undefined,
  scheme: Scheme,
  card: KapiRgbColor,
  bg: KapiRgbColor = card
): ResolvedToneFamilies => {
  const out: ResolvedToneFamilies = { tokens: {}, names: [], problems: [] };
  if (!families) return out;
  const surfaces = { card: opaque(card), bg: opaque(bg) };
  for (const [name, family] of Object.entries(families)) {
    const halves = readSchemes(name, family);
    if ("reason" in halves) {
      out.problems.push(halves);
      continue;
    }
    const ramp = rampFor(halves, scheme, surfaces);
    out.names.push(name);
    out.tokens[`${TONE_FAMILY_PREFIX}${name}`] = ramp.color;
    out.tokens[`${TONE_FAMILY_PREFIX}${name}-bg`] = ramp.bg;
    out.tokens[`${TONE_FAMILY_PREFIX}${name}-border`] = ramp.border;
    out.tokens[`${TONE_FAMILY_PREFIX}${name}-fg`] = ramp.fg;
  }
  return out;
};

/**
 * The four local slots (`--kapi-tone`, `-bg`, `-fg`, `-border`) a component sets inline for a
 * registered family. Component CSS reads these and nothing else, so one rule per component draws
 * every family, and a family name never has to appear in a stylesheet.
 */
export const toneFamilyStyle = (name: string): Record<string, string> => ({
  "--kapi-tone": `var(${TONE_FAMILY_PREFIX}${name})`,
  "--kapi-tone-bg": `var(${TONE_FAMILY_PREFIX}${name}-bg)`,
  "--kapi-tone-fg": `var(${TONE_FAMILY_PREFIX}${name}-fg)`,
  "--kapi-tone-border": `var(${TONE_FAMILY_PREFIX}${name}-border)`
});

/** What a `tone` draws: the value a component should use, and the inline slots a family needs. */
export type KapiToneLook<T extends string> = {
  /** The tone the component draws with: the given one, or `undefined` for an unregistered family. */
  tone: T | undefined;
  /** The four local slots, set inline, when the tone is a registered family. */
  style: Record<string, string> | undefined;
  /** The name of a family that is NOT registered, so the caller can warn once. */
  unregistered: string | null;
};

/**
 * What a `tone` draws, given the family names a root has registered. Pure on purpose: `useToneLook`
 * resolves ONE tone and is a hook, so it cannot be called inside the `map` of a component whose
 * tone is PER ITEM (a timeline's dots, a segmented control's options). Those components read the
 * names once, at the top, and call this for each item.
 *
 * A built-in tone (or an appearance word like `solid`) passes through and carries no style. A
 * registered family comes back with its four slots. One that is NOT registered comes back as
 * `undefined` — the component's default — and names itself in `unregistered`, because
 * `var(--kapi-family-x)` would resolve to nothing and leave the element with no colour at all.
 */
export const resolveToneLook = <T extends string>(
  names: ReadonlySet<string>,
  tone: T | undefined
): KapiToneLook<T> => {
  if (tone === undefined || RESERVED_TONE_NAMES.has(tone)) {
    return { tone, style: undefined, unregistered: null };
  }
  if (names.has(tone)) return { tone, style: toneFamilyStyle(tone), unregistered: null };
  return { tone: undefined, style: undefined, unregistered: tone };
};

/** One text-on-background pair of a family that falls below the threshold. */
export type KapiToneFamilyContrastFailure = {
  /** The family's name. */
  family: string;
  /** The scheme where it fails. */
  scheme: Scheme;
  /** The slot that carries the text: `color` or `fg`. */
  foreground: "color" | "fg";
  /** What is behind it: `card`, `page` (the app background), `bg` (its own tint) or `color` (solid). */
  background: "card" | "page" | "bg" | "color";
  /** Measured WCAG contrast ratio, 1 to 21. */
  ratio: number;
  /** The minimum it had to reach. */
  threshold: number;
};

/** Options of `checkToneFamilyContrast`. */
export type KapiToneFamilyContrastOptions = {
  /** Check one scheme only. Default: both. */
  scheme?: Scheme | undefined;
  /**
   * The card and page colours to measure against, per scheme, when the app's brand changed them.
   * Default: the ones each scheme ships with.
   */
  surfaces?:
    | {
        light?: { bg?: string | undefined; card?: string | undefined } | undefined;
        dark?: { bg?: string | undefined; card?: string | undefined } | undefined;
      }
    | undefined;
  /** Minimum ratio a pair must reach. @default 4.5 */
  threshold?: number | undefined;
};

/* The checker's vocabulary has a fixed state (`danger`) with exactly the four pairs a family needs:
   its colour on the card, on the page and on its tint, and its `-fg` on the solid. A family is
   measured BY the existing checker through that alias, so there is one contrast implementation. */
const SLOT_OF_TOKEN: Record<string, "color" | "fg"> = {
  "--kapi-danger": "color",
  "--kapi-danger-fg": "fg"
};
const SURFACE_OF_TOKEN: Record<string, KapiToneFamilyContrastFailure["background"]> = {
  "--kapi-card": "card",
  "--kapi-bg": "page",
  "--kapi-danger-bg": "bg",
  "--kapi-danger": "color"
};

/**
 * Measures every registered family in each scheme with `checkThemeContrast` and returns the pairs
 * under the threshold, worst first. Adapted schemes pass by construction, so a failure points at
 * something the app wrote down: a pale `color`, an `fg` that fights its `color`, a hand-set `bg`.
 * This is the only place a family's contrast is checked in unit tests; jsdom resolves no colours,
 * so on screen it is `visual/a11y.spec.ts` (axe `color-contrast`, real Chromium) that sees it.
 */
export const checkToneFamilyContrast = (
  families: KapiToneFamilies,
  options: KapiToneFamilyContrastOptions = {}
): KapiToneFamilyContrastFailure[] => {
  const schemes: Scheme[] = options.scheme ? [options.scheme] : ["light", "dark"];
  const failures: KapiToneFamilyContrastFailure[] = [];
  for (const scheme of schemes) {
    const base = baseSurfaces(scheme);
    const given = options.surfaces?.[scheme];
    const card = parseColor(given?.card ?? "") ?? (parseColor(base.card) as KapiRgbColor);
    const bg = parseColor(given?.bg ?? "") ?? (parseColor(base.bg) as KapiRgbColor);
    for (const name of resolveToneFamilies(families, scheme, card, bg).names) {
      const halves = readSchemes(name, families[name]) as { light?: KapiToneColors; dark?: KapiToneColors };
      const ramp = rampFor(halves, scheme, { card: opaque(card), bg: opaque(bg) });
      const measured = checkThemeContrast(
        {
          "--kapi-card": formatHex(card),
          "--kapi-bg": formatHex(bg),
          "--kapi-danger": ramp.color,
          "--kapi-danger-bg": ramp.bg,
          "--kapi-danger-fg": ramp.fg
        },
        { threshold: options.threshold }
      );
      for (const failure of measured) {
        const foreground = SLOT_OF_TOKEN[failure.foreground];
        const background = SURFACE_OF_TOKEN[failure.background];
        if (!foreground || !background) continue;
        failures.push({
          family: name,
          scheme,
          foreground,
          background,
          ratio: failure.ratio,
          threshold: failure.threshold
        });
      }
    }
  }
  return failures.sort((a, b) => a.ratio - b.ratio);
};
