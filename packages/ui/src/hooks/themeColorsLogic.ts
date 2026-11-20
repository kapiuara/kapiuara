// Pure helpers for the user's custom theme colors: validate what comes out of localStorage and
// merge the layers (brand < accent < user). No DOM; storage access stays in useKapiTheme.ts.
import type { KapiThemeColors } from "./themeDeriveLogic";

/**
 * A brand per colour scheme: `light` colours apply only while the light theme shows, `dark` only
 * while the dark one does. A scheme left out carries no brand (the base theme shows through); the
 * other half is never inherited, so a light `bg` cannot leak into dark.
 */
export type KapiBrandThemeSchemes = {
  /** Brand colours for the light scheme. */
  light?: KapiThemeColors | undefined;
  /** Brand colours for the dark scheme. */
  dark?: KapiThemeColors | undefined;
};

/**
 * The product's brand: either one `KapiThemeColors` that applies to BOTH schemes (the original
 * form, unchanged), or `{ light, dark }` to tune each scheme. A value with a `light` or `dark`
 * key is the per-scheme form; there is no mixing of flat colours with those keys.
 */
export type KapiBrandTheme = KapiThemeColors | KapiBrandThemeSchemes;

/** The keys a stored theme may carry; anything else is dropped. */
const THEME_COLOR_KEYS = [
  "bg",
  "card",
  "line",
  "primary",
  "ink",
  "success",
  "info",
  "warning",
  "danger",
  "font"
] as const satisfies readonly (keyof KapiThemeColors)[];

/** Shared empty value, so "no theme" is referentially stable across renders. */
export const NO_THEME_COLORS: KapiThemeColors = Object.freeze({});

/** Keeps only known keys with non-empty string values. */
export const sanitizeThemeColors = (input: unknown): KapiThemeColors => {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return NO_THEME_COLORS;
  const record = input as Record<string, unknown>;
  const out: KapiThemeColors = {};
  for (const key of THEME_COLOR_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) out[key] = value.trim();
  }
  return Object.keys(out).length ? out : NO_THEME_COLORS;
};

/** Parses the stored JSON. Broken or invalid JSON counts as "no theme"; it never throws. */
export const parseStoredThemeColors = (raw: string | null | undefined): KapiThemeColors => {
  if (!raw) return NO_THEME_COLORS;
  try {
    return sanitizeThemeColors(JSON.parse(raw));
  } catch {
    return NO_THEME_COLORS;
  }
};

/** Serializes for storage; "no theme" is the empty string (like the accent). */
export const serializeThemeColors = (colors: KapiThemeColors): string =>
  Object.keys(colors).length ? JSON.stringify(colors) : "";

/** Picks the brand colours for the scheme that shows. A flat brand is returned as is, for both. */
export const resolveBrandTheme = (
  brand: KapiBrandTheme | undefined,
  scheme: "light" | "dark"
): KapiThemeColors | undefined => {
  if (!brand) return undefined;
  if ("light" in brand || "dark" in brand) return (brand as KapiBrandThemeSchemes)[scheme];
  return brand as KapiThemeColors;
};

/** Merges layers left to right: a later layer wins color by color; unset values never clobber. */
export const mergeThemeColors = (...layers: (KapiThemeColors | null | undefined)[]): KapiThemeColors => {
  const out: KapiThemeColors = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of THEME_COLOR_KEYS) {
      const value = layer[key];
      if (value) out[key] = value;
    }
  }
  return out;
};
