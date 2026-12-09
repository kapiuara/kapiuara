// Institution preset + system accent → one brand theme. Pure: the root wiring calls it and hands the
// result to `themeRootStyle`, so the person's own choices (`setAccent`, custom theme) still win.
import {
  accentRoles,
  accentSeed,
  resolveAccent,
  type KapiAccent,
  type KapiAccentSetting
} from "./accentLogic";
import { formatHex, parseColor } from "./colorLogic";
import { TINTED_NEUTRAL_KEYS, tintedNeutrals } from "./neutralTintLogic";
import { baseSurfaces } from "./themeDeriveLogic";
import type { KapiBrandColors, KapiBrandTheme, KapiBrandThemeSchemes } from "./themeColorsLogic";
import type { KapiThemeRadii } from "./themeDeriveLogic";

/**
 * What an institution sets per scheme: its two font families, always, and optionally the four
 * neutrals (page, card, line, ink). Without them each system's `accent` tints the neutrals in its own
 * hue (`tintedNeutrals`); with them every system of the institution shares that page.
 *
 * The fonts are NOT `Required<Pick<KapiBrandColors, …>>`: with `exactOptionalPropertyTypes` the
 * convention is `font?: string | undefined`, and `Required` only drops the `?`, keeping the
 * `| undefined` that was written out. `-?` plus `NonNullable` strips both. The neutrals are optional and,
 * like every optional member of the library, admit `undefined`: left out or `undefined`, the accent
 * tints them.
 */
export type KapiInstitutionColors = {
  [K in "font" | "fontHeading"]-?: NonNullable<KapiBrandColors[K]>;
} & {
  [K in "bg" | "card" | "line" | "ink"]?: NonNullable<KapiBrandColors[K]> | undefined;
};

/** What an institution fixes for every one of its systems: type, shape and, optionally, neutrals. */
export type KapiInstitutionPreset = {
  /** Full name, for documentation and pickers. */
  label: string;
  /** Accent of a system that has not picked its own (a preset name or a colour). */
  accent: KapiAccent;
  /**
   * Fonts of each scheme (plus, optionally, page, card, line and ink) and the shared radii. `dark` is optional:
   * without it the dark scheme is kapiuara's own (the same for every system of the family) with the
   * institution's fonts, which is what most institutions want.
   */
  brand: {
    light: KapiInstitutionColors;
    dark?: KapiInstitutionColors | undefined;
    radii: KapiThemeRadii;
  };
};

/*
 * There is no table of institutions here, on purpose. The library belongs to none: it is used at
 * several, and at projects that are not institutions at all. An institution writes its own
 * `KapiInstitutionPreset` in its own code (its colours, its fonts, its radii) and passes it to every
 * root of its systems; the fonts it names are loaded by that app.
 */

/** Inputs of `composeBrandTheme`, the three layers a root can receive. */
export type KapiBrandLayers = {
  /** Institution preset: the bottom layer, written by the app. */
  institution?: KapiInstitutionPreset | undefined;
  /** The app's own brand theme: wins over the institution, key by key. */
  brandTheme?: KapiBrandTheme | undefined;
  /**
   * The system's accent: replaces the primary of both schemes, adjusted to read on each. One colour
   * for both, `{ light, dark }` one per scheme, or `{ action, mark }` to give the brand mark its own
   * colour (`KapiAccentRoles`).
   */
  accent?: KapiAccentSetting | undefined;
};

type Scheme = "light" | "dark";

const splitBrand = (
  brand: KapiBrandTheme | undefined
): { schemes: Partial<Record<Scheme, KapiBrandColors>>; radii: KapiThemeRadii | undefined } => {
  if (!brand) return { schemes: {}, radii: undefined };
  const { radii, ...rest } = brand as KapiBrandTheme & { radii?: KapiThemeRadii };
  if ("light" in rest || "dark" in rest) {
    const per = rest as KapiBrandThemeSchemes;
    return {
      schemes: { ...(per.light ? { light: per.light } : {}), ...(per.dark ? { dark: per.dark } : {}) },
      radii
    };
  }
  const flat = rest as KapiBrandColors;
  return { schemes: { light: flat, dark: flat }, radii };
};

const surfacesOf = (colors: KapiBrandColors, scheme: Scheme): { bg: string; card: string } => {
  const base = baseSurfaces(scheme);
  const readable = (value: string | undefined, fallback: string): string =>
    value && parseColor(value) ? value : fallback;
  return { bg: readable(colors.bg, base.bg), card: readable(colors.card, base.card) };
};

/** The institution's colours for one scheme; a preset without `dark` lends only its fonts to it. */
const institutionColors = (
  preset: KapiInstitutionPreset | undefined,
  scheme: Scheme
): KapiBrandColors | undefined => {
  if (!preset) return undefined;
  const own = preset.brand[scheme];
  if (own) return own;
  const { font, fontHeading } = preset.brand.light;
  return { font, fontHeading };
};

/** The seed of an accent as a colour string (a preset name becomes its colour). */
const accentSeedHex = (accent: KapiAccent): string => {
  const seed = accentSeed(accent);
  return seed ? formatHex({ ...seed, a: 1 }) : "";
};

/**
 * Folds the three layers into one per-scheme brand theme: institution < `brandTheme` < accent.
 * Colours and pinned `tokens` stack key by key; radii come from the brand, else the institution.
 * The system's accent also tints the neutrals (`bg`, `card`, `line`, `ink`) that neither the
 * institution nor the brand theme set (`tintedNeutrals`): each system gets a page in its own hue,
 * and any of the four can be pinned back by those layers or by `tokens`.
 * The accent (or the institution's default one, when neither the brand nor the system set a
 * primary) is resolved per scheme against that scheme's own page and card, so it reads in both.
 *
 * With no institution and no accent it returns `brandTheme` itself, the same reference: nothing
 * changes for an app that does not use them.
 */
export const composeBrandTheme = ({
  institution,
  brandTheme,
  accent
}: KapiBrandLayers): KapiBrandTheme | undefined => {
  if (!institution && !accent) return brandTheme;
  const preset = institution;
  const app = splitBrand(brandTheme);
  const out: KapiBrandThemeSchemes & { radii?: KapiThemeRadii } = {};
  for (const scheme of ["light", "dark"] as const) {
    const own = app.schemes[scheme];
    const merged: KapiBrandColors = { ...institutionColors(preset, scheme), ...own };
    const tokens = { ...own?.tokens };
    if (Object.keys(tokens).length) merged.tokens = tokens;
    const roles = accent === undefined ? {} : accentRoles(accent, scheme);
    // The system's own accent tints the neutrals nobody pinned (institution or brand theme).
    const tint = roles.action ? tintedNeutrals(accentSeedHex(roles.action), scheme) : null;
    if (tint) for (const key of TINTED_NEUTRAL_KEYS) if (!merged[key]) merged[key] = tint[key];
    const wanted = roles.action ?? (own?.primary ? undefined : preset?.accent);
    const primary = wanted ? resolveAccent(wanted, scheme, surfacesOf(merged, scheme)) : null;
    if (primary) merged.primary = primary;
    // The mark is used as given: only a preset name is translated to its colour.
    const markSeed = roles.mark ? accentSeed(roles.mark) : null;
    if (markSeed) merged.mark = formatHex({ ...markSeed, a: 1 });
    out[scheme] = merged;
  }
  const radii = app.radii ?? preset?.brand.radii;
  if (radii) out.radii = { ...radii };
  return out;
};

/**
 * The accent a root composes with: the person's own colour (`setAccent`) when it is one kapiuara
 * reads (a preset name, hex or `rgb()`), else the system's. `personal` says the person's won, so the
 * caller does not apply it a second time on top. Composing with it, and not only overriding the
 * primary, is what makes the page follow the person's colour too and keeps the action at AA.
 */
export const accentForRoot = (
  system: KapiAccentSetting | undefined,
  person: string | null | undefined
): { accent: KapiAccentSetting | undefined; personal: boolean } =>
  person && accentSeed(person) ? { accent: person, personal: true } : { accent: system, personal: false };
