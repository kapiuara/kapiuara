// System accent: one base colour per system, adjusted per scheme so it reads (WCAG AA) on the
// surfaces of that scheme. Pure: no DOM, no React. The root wiring folds it into the brand theme.
import { contrastRatio, formatHex, mixColors, parseColor, type KapiRgbColor } from "./colorLogic";
import { baseSurfaces } from "./themeDeriveLogic";

/**
 * Named accents: twelve hues spread around the colour wheel, so ten or more systems can each take
 * one and still be told apart at a glance. Every one is validated in both schemes (see
 * `accentLogic.test.ts`): after `resolveAccent` it keeps 4.5:1 against the page and the card, and
 * any two stay visibly different.
 */
export const KAPI_ACCENTS = {
  red: "#d32f2f",
  orange: "#ef6c00",
  amber: "#d4a000",
  lime: "#7c9a00",
  green: "#1e8e3e",
  teal: "#00897b",
  cyan: "#0097c7",
  blue: "#1a5fd0",
  indigo: "#4b3fb5",
  violet: "#8e44e0",
  pink: "#e0337a",
  slate: "#4a6283"
} as const satisfies Record<string, string>;

/** Name of a preset accent (`KAPI_ACCENTS`). */
export type KapiAccentName = keyof typeof KAPI_ACCENTS;

/** A system accent: a preset name or any colour `parseColor` reads (hex or `rgb()`). */
export type KapiAccent = KapiAccentName | (string & {});

/** One colour for both schemes, or `{ light, dark }`, one per scheme. */
export type KapiAccentByScheme = KapiAccent | { light: KapiAccent; dark: KapiAccent };

/** The two colour roles of a system. Each one is a colour or `{ light, dark }`. */
export type KapiAccentRoles = {
  /**
   * The ACTION colour (`--kapi-primary`): buttons, links, selected text. Adjusted in each scheme by
   * `resolveAccent` until it reads (AA) on the page and the card. Unset, the brand's or the
   * institution's primary stays.
   */
  action?: KapiAccentByScheme | undefined;
  /**
   * The MARK colour (`--kapi-mark`): the frame's stripe and the active indicators (navigation
   * underline, index and tree bars, current app tile). Used as given, NOT darkened: it is decoration
   * next to text that already reads. Indicators still need 3:1 against the page (WCAG 1.4.11), so
   * where the mark does not reach it they stay on the action colour (`--kapi-indicator`). Unset, the
   * mark is the action colour.
   */
  mark?: KapiAccentByScheme | undefined;
};

/**
 * The colour a system passes to its root (`accent`). A colour, or `{ light, dark }`, is the action
 * colour and the mark follows it, as it always did. `{ action, mark }` gives each role its own:
 * `{ action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" }`.
 */
export type KapiAccentSetting = KapiAccentByScheme | KapiAccentRoles;

const forScheme = (
  value: KapiAccentByScheme | undefined,
  scheme: "light" | "dark"
): KapiAccent | undefined => (value === undefined || typeof value === "string" ? value : value[scheme]);

/** The roles of one scheme out of a setting. A colour or `{ light, dark }` sets only the action. */
export const accentRoles = (
  setting: KapiAccentSetting,
  scheme: "light" | "dark"
): { action?: KapiAccent | undefined; mark?: KapiAccent | undefined } => {
  if (typeof setting === "string" || "light" in setting || "dark" in setting)
    return { action: forScheme(setting as KapiAccentByScheme, scheme) };
  const roles = setting as KapiAccentRoles;
  return { action: forScheme(roles.action, scheme), mark: forScheme(roles.mark, scheme) };
};

/** Minimum contrast the resolved accent keeps against the page and the card (WCAG AA, text). */
export const ACCENT_MIN_CONTRAST = 4.5;

const BLACK: KapiRgbColor = { r: 0, g: 0, b: 0, a: 1 };
const WHITE: KapiRgbColor = { r: 255, g: 255, b: 255, a: 1 };

/** The surfaces the accent has to read on: page background and card. */
export type KapiAccentSurfaces = { bg: string; card: string };

const lowestContrast = (color: KapiRgbColor, surfaces: readonly KapiRgbColor[]): number =>
  Math.min(...surfaces.map((s) => contrastRatio(color, s)));

/** Seed colour of an accent: the preset's value, or the colour itself. `null` if unreadable. */
export const accentSeed = (accent: KapiAccent): KapiRgbColor | null =>
  parseColor(accent in KAPI_ACCENTS ? KAPI_ACCENTS[accent as KapiAccentName] : accent);

/**
 * The accent for one scheme, as `#rrggbb`. In light it is darkened toward black, in dark it is
 * lightened toward white, in 1% steps, only as far as it takes to reach `ACCENT_MIN_CONTRAST`
 * against both surfaces (page and card). A seed that already reads is returned as is. The ink on
 * top of it (`--kapi-primary-fg`) is chosen later by `deriveTheme` from the same colour, and with
 * 4.5:1 against the card the white (light) or near-black (dark) label reads too.
 *
 * `surfaces` defaults to the base theme's; pass the brand's when it changes them. Returns `null`
 * for an accent `parseColor` does not read (a CSS keyword, `hsl()`), so the caller can leave the
 * brand untouched instead of guessing.
 */
export const resolveAccent = (
  accent: KapiAccent,
  scheme: "light" | "dark",
  surfaces: KapiAccentSurfaces = baseSurfaces(scheme)
): string | null => {
  const seed = accentSeed(accent);
  if (!seed) return null;
  const bgs = [surfaces.bg, surfaces.card].map(parseColor).filter((c): c is KapiRgbColor => c !== null);
  const opaque = { ...seed, a: 1 };
  if (!bgs.length) return formatHex(opaque);
  const toward = scheme === "light" ? BLACK : WHITE;
  for (let step = 0; step <= 100; step += 1) {
    // Measured on the rounded hex, the value that is emitted: rounding can lose a hundredth.
    const hex = formatHex(mixColors(toward, opaque, step));
    if (lowestContrast(parseColor(hex) as KapiRgbColor, bgs) >= ACCENT_MIN_CONTRAST) return hex;
  }
  return formatHex(toward);
};
