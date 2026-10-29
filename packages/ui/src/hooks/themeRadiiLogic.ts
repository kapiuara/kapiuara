// Pure helpers for the user's custom theme radii: validate what comes out of localStorage and
// merge the layers. No DOM; storage access stays in useKapiTheme.ts. Same shape as themeColorsLogic.ts.
import { RADIUS_PX_PATTERN, RADIUS_SHAPE_PATTERN, type KapiThemeRadii } from "./themeDeriveLogic";

/** The knobs a stored theme may carry, each with the pattern its value must match; anything else is dropped. */
const THEME_RADII_KEYS = {
  control: RADIUS_PX_PATTERN,
  box: RADIUS_PX_PATTERN,
  surface: RADIUS_PX_PATTERN,
  squircle: RADIUS_SHAPE_PATTERN
} as const satisfies Record<keyof KapiThemeRadii, RegExp>;

/** Shared empty value, so "no radii" is referentially stable across renders. */
export const NO_THEME_RADII: KapiThemeRadii = Object.freeze({});

/** Keeps only known knobs whose value is a well-formed length (`control`/`box`/`surface`: px; `squircle`: px or %). */
export const sanitizeThemeRadii = (input: unknown): KapiThemeRadii => {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return NO_THEME_RADII;
  const record = input as Record<string, unknown>;
  const out: KapiThemeRadii = {};
  for (const key of Object.keys(THEME_RADII_KEYS) as (keyof KapiThemeRadii)[]) {
    const value = record[key];
    if (typeof value === "string" && THEME_RADII_KEYS[key].test(value.trim())) out[key] = value.trim();
  }
  return Object.keys(out).length ? out : NO_THEME_RADII;
};

/** Parses the stored JSON. Broken or invalid JSON counts as "no radii"; it never throws. */
export const parseStoredThemeRadii = (raw: string | null | undefined): KapiThemeRadii => {
  if (!raw) return NO_THEME_RADII;
  try {
    return sanitizeThemeRadii(JSON.parse(raw));
  } catch {
    return NO_THEME_RADII;
  }
};

/** Serializes for storage; "no radii" is the empty string (like the colors). */
export const serializeThemeRadii = (radii: KapiThemeRadii): string =>
  Object.keys(radii).length ? JSON.stringify(radii) : "";

/** Merges layers left to right: a later layer wins knob by knob; unset values never clobber. */
export const mergeThemeRadii = (...layers: (KapiThemeRadii | null | undefined)[]): KapiThemeRadii => {
  const out: KapiThemeRadii = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of Object.keys(THEME_RADII_KEYS) as (keyof KapiThemeRadii)[]) {
      const value = layer[key];
      if (value) out[key] = value;
    }
  }
  return out;
};
