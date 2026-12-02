// Institution preset + system accent → one brand theme. Pure: the root wiring calls it and hands the
// result to `themeRootStyle`, so the person's own choices (`setAccent`, custom theme) still win.
import { resolveAccent, type KapiAccent } from "./accentLogic";
import { parseColor } from "./colorLogic";
import { baseSurfaces } from "./themeDeriveLogic";
import type { KapiBrandColors, KapiBrandTheme, KapiBrandThemeSchemes } from "./themeColorsLogic";
import type { KapiThemeRadii } from "./themeDeriveLogic";

/** What an institution fixes for every one of its systems: neutrals, type and shape. */
export type KapiInstitutionPreset = {
  /** Full name, for documentation and pickers. */
  label: string;
  /** Accent of a system that has not picked its own (a preset name or a colour). */
  accent: KapiAccent;
  /** Colours of each scheme (page, card, line, ink, fonts) and the shared radii. */
  brand: {
    light: Required<Pick<KapiBrandColors, "bg" | "card" | "line" | "ink" | "font" | "fontHeading">>;
    dark: Required<Pick<KapiBrandColors, "bg" | "card" | "line" | "ink" | "font" | "fontHeading">>;
    radii: KapiThemeRadii;
  };
};

const UCU_FONT = '"Public Sans", "Roboto Variable", "Roboto", system-ui, sans-serif';
const UCU_FONT_HEADING = '"Bricolage Grotesque", "Public Sans", "Roboto Variable", system-ui, sans-serif';

/**
 * Institution presets: what makes every system of an institution look like one family. They fix
 * the neutrals, the type and the radii; the colour of each system is its `accent`, so ten systems
 * share the frame and can still be told apart.
 *
 * `ucu` (Universidad de Concepción del Uruguay) takes its values from the Portal UCU: warm page,
 * navy ink, Public Sans with Bricolage Grotesque for headings. The fonts are not bundled (the
 * library ships none but Roboto): the app loads them, and without them the stack falls back to
 * Roboto and the system font.
 */
export const KAPI_INSTITUTIONS = {
  ucu: {
    label: "Universidad de Concepción del Uruguay",
    accent: "#0b2545",
    brand: {
      light: {
        bg: "#f5f3ee",
        card: "#ffffff",
        line: "#e6e9ee",
        ink: "#0e1b2c",
        font: UCU_FONT,
        fontHeading: UCU_FONT_HEADING
      },
      dark: {
        bg: "#0b1626",
        card: "#13223a",
        line: "#22344f",
        ink: "#e9eef6",
        font: UCU_FONT,
        fontHeading: UCU_FONT_HEADING
      },
      radii: { control: "10px", box: "8px", surface: "18px" }
    }
  }
} as const satisfies Record<string, KapiInstitutionPreset>;

/** Name of an institution preset (`KAPI_INSTITUTIONS`). */
export type KapiInstitution = keyof typeof KAPI_INSTITUTIONS;

/** Inputs of `composeBrandTheme`, the three layers a root can receive. */
export type KapiBrandLayers = {
  /** Institution preset: the bottom layer. */
  institution?: KapiInstitution | undefined;
  /** The app's own brand theme: wins over the institution, key by key. */
  brandTheme?: KapiBrandTheme | undefined;
  /** The system's accent: replaces the primary of both schemes, adjusted to read on each. */
  accent?: KapiAccent | undefined;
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

/**
 * Folds the three layers into one per-scheme brand theme: institution < `brandTheme` < accent.
 * Colours and pinned `tokens` stack key by key; radii come from the brand, else the institution.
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
  const preset: KapiInstitutionPreset | undefined = institution ? KAPI_INSTITUTIONS[institution] : undefined;
  const app = splitBrand(brandTheme);
  const out: KapiBrandThemeSchemes & { radii?: KapiThemeRadii } = {};
  for (const scheme of ["light", "dark"] as const) {
    const own = app.schemes[scheme];
    const merged: KapiBrandColors = { ...preset?.brand[scheme], ...own };
    const tokens = { ...own?.tokens };
    if (Object.keys(tokens).length) merged.tokens = tokens;
    const wanted = accent ?? (own?.primary ? undefined : preset?.accent);
    const primary = wanted ? resolveAccent(wanted, scheme, surfacesOf(merged, scheme)) : null;
    if (primary) merged.primary = primary;
    out[scheme] = merged;
  }
  const radii = app.radii ?? preset?.brand.radii;
  if (radii) out.radii = { ...radii };
  return out;
};
