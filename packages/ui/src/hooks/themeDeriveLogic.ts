// Derives a complete set of token overrides from ten base values (`deriveTheme`). Pure: no DOM,
// no runtime dependency. `@kapiuara/tokens` is a devDependency, so it is only imported as a TYPE
// (erased at compile time) and only for internal checks: it must not appear in an exported
// signature, or the published `.d.ts` would import a package the app does not have (`deriveTheme`
// returns `--kapi-*` keys; the build fails on such an import). Every token name below is spelled
// out, and a test closes the drift against `tokens.css`.
//
// What it does NOT emit, on purpose:
//  - the twelve tokens `tokens.css` already derives from `--kapi-primary` with `color-mix()`
//    (`-primary-ink`, `-primary-soft`, `-primary-bg`, `-primary-border`, five tinted shadows and
//    three focus rings): overriding `--kapi-primary` inline recolors them for free;
//  - shadows, z-index, spacing and typography: they come from the base theme, already tuned.
// Radii are different: the base theme supplies them, but a theme may set up to four knobs
// (`radii.control`, `radii.box`, `radii.surface`, `radii.squircle`) that derive the whole scale (see `deriveRadii`).
//
// It does NOT reproduce the repo's own light theme. That one is hand-tuned (the ink ramp drifts in
// hue and its band is narrow by design); `deriveTheme` aims at "coherent and readable", not at
// imitating a manual adjustment. Do not calibrate the ratios to match it.
import type { KapiTokenName } from "@kapiuara/tokens";
import {
  contrastRatio,
  formatHex,
  mixColors,
  parseColor,
  readableForeground,
  type KapiRgbColor
} from "./colorLogic";

/** The base colors a custom theme sets; everything else is derived from them. */
export type KapiThemeColors = {
  /** Page background (`--kapi-bg`). */
  bg?: string | undefined;
  /** Card and raised-surface background (`--kapi-card`). */
  card?: string | undefined;
  /** Hairlines and dividers' base (`--kapi-line`). */
  line?: string | undefined;
  /**
   * ACTION colour (`--kapi-primary`): buttons, links, selected text, focus rings. It has to read as
   * text; `accent` adjusts it to AA, a brand theme is trusted as written.
   */
  primary?: string | undefined;
  /**
   * MARK colour of the brand (`--kapi-mark`): the frame's stripe (`KapiAppBar accent="stripe"`) and the
   * active indicators (`--kapi-indicator`: navigation underline, index and tree bars, current app
   * tile). Used as given, not adjusted to text contrast. The indicators take it only where it reaches
   * 3:1 against the page and the card (WCAG 1.4.11); otherwise they stay on `primary`. Colour is
   * never the only cue of a selected item: the indicator is a shape, its text changes ink and it
   * carries `aria-current`/`aria-selected`. Unset, it is `primary`.
   */
  mark?: string | undefined;
  /** Main text color (`--kapi-ink`). */
  ink?: string | undefined;
  /** Success state color (`--kapi-success`). */
  success?: string | undefined;
  /** Informational state color (`--kapi-info`). */
  info?: string | undefined;
  /** Warning state color (`--kapi-warning`). */
  warning?: string | undefined;
  /** Danger state color (`--kapi-danger`). */
  danger?: string | undefined;
  /** Font stack, passed through as-is (`--kapi-font`). */
  font?: string | undefined;
  /**
   * Font stack for headings (`--kapi-font-heading`), passed through as-is. Unset, headings use
   * `--kapi-font` like everything else, so leaving it out changes nothing.
   */
  fontHeading?: string | undefined;
  /**
   * Monospace font stack (`--kapi-font-mono`), passed through as-is: what code, keys, `KapiText mono`
   * and `mono` inputs read. Unset, the token's system monospace stack stays. A person's own font
   * choice does not drop it: that choice is about reading text, not about code.
   */
  fontMono?: string | undefined;
  /**
   * Base text size of the root, passed through as-is (`"0.9375rem"`, `"15px"`), as
   * `--kapi-text-size`. Unset, the root inherits the page's size, as it always did. It is the
   * reading size of the page around the components; the components' own scale (`--kapi-fs-*`) does
   * not move.
   */
  textSize?: string | undefined;
  /** Base line height of the root, passed through as-is (`"1.6"`), as `--kapi-text-lh`. Unset, inherited. */
  lineHeight?: string | undefined;
};

/** The radius knobs a custom theme sets; each one derives a tier of the radius scale. */
export type KapiThemeRadii = {
  /** Anchor of the control tier, a px length (`10px`): xs, inner, sm, ctl-sm, md and group (`--kapi-radius-md`). */
  control?: string | undefined;
  /** Anchor of the box tier, a px length (`10px`): check and box, the shape of checkboxes and textareas (`--kapi-radius-box`). */
  box?: string | undefined;
  /** Anchor of the surface tier, a px length (`18px`): lg, xl, the card radius and surfaces (`--kapi-radius-surface`). */
  surface?: string | undefined;
  /** Corner of square fixed-size controls, a percentage or px length, passed as-is (`--kapi-radius-squircle`). */
  squircle?: string | undefined;
};

/** A user theme: which built-in theme it stands on, and the base values it overrides. */
export type KapiCustomTheme = {
  /** The built-in theme that supplies everything not derived, and the defaults for unset colors. */
  base: "light" | "dark";
  /** The base values; an unset or unparseable color falls back to the base theme's own. */
  colors: KapiThemeColors;
  /** The radius knobs; an unset or invalid one leaves its whole tier at the base theme's values. */
  radii?: KapiThemeRadii | undefined;
  /**
   * The categorical data palette, slot by slot, at most `SERIES_SLOTS` entries. Leave it out and
   * slot 1 still follows the brand, because the base theme spells it `var(--kapi-primary)`; this
   * is for taking over the rest. Order is meaning here: series N is always slot N.
   */
  series?: readonly string[] | undefined;
};

/** How many categorical slots the palette has. A ninth series folds into "other", never a new hue. */
export const SERIES_SLOTS = 8;

/** A px length such as `10px` or `999px`: what the `control`, `box` and `surface` knobs accept. */
export const RADIUS_PX_PATTERN = /^\d+(\.\d+)?px$/;
/** A px length or a percentage such as `32%`: what the `squircle` knob accepts. */
export const RADIUS_SHAPE_PATTERN = /^\d+(\.\d+)?(px|%)$/;

/* Each step as a multiple of its tier's anchor (`md` = 10px for controls, `box` = 10px, `surface` = 18px). */
const CONTROL_RADII = {
  "--kapi-radius-xs": 0.6,
  "--kapi-radius-inner": 0.7,
  "--kapi-radius-sm": 0.8,
  "--kapi-radius-ctl-sm": 0.9,
  "--kapi-radius-md": 1,
  "--kapi-radius-group": 1.1
} as const satisfies Partial<Record<KapiTokenName, number>>;
/* Boxes (checkbox, textarea) have their own tier so a pill-shaped control theme leaves them alone. */
const BOX_RADII = {
  "--kapi-radius-check": 0.6,
  "--kapi-radius-box": 1
} as const satisfies Partial<Record<KapiTokenName, number>>;
const SURFACE_RADII = {
  "--kapi-radius-lg": 12 / 18,
  "--kapi-radius-xl": 14 / 18,
  "--kapi-radius": 16 / 18,
  "--kapi-radius-surface": 1
} as const satisfies Partial<Record<KapiTokenName, number>>;

/** `ratio × anchor`, clamped to 999px (the pill), one decimal at most and no useless `.0`. */
const scaleRadius = (anchor: number, ratio: number): string =>
  `${Math.min(999, Math.round(anchor * ratio * 10) / 10)}px`;

/**
 * The radius tokens a theme's knobs derive. Three tiers on purpose: controls, boxes and surfaces scale
 * apart, because a pill control (`999px`) must not turn cards, tables, checkboxes or textareas into circles. A knob that
 * is unset or invalid emits nothing, so its tier keeps the base theme's values. `--kapi-radius-pill`
 * is never derived.
 */
const deriveRadii = (radii: KapiThemeRadii): Partial<Record<KapiTokenName, string>> => {
  const out: Partial<Record<KapiTokenName, string>> = {};
  const tiers: [string | undefined, Record<string, number>][] = [
    [radii.control, CONTROL_RADII],
    [radii.box, BOX_RADII],
    [radii.surface, SURFACE_RADII]
  ];
  for (const [value, steps] of tiers) {
    const text = value?.trim();
    if (!text || !RADIUS_PX_PATTERN.test(text)) continue;
    const anchor = parseFloat(text);
    for (const [name, ratio] of Object.entries(steps))
      out[name as KapiTokenName] = scaleRadius(anchor, ratio);
  }
  const squircle = radii.squircle?.trim();
  if (squircle && RADIUS_SHAPE_PATTERN.test(squircle)) out["--kapi-radius-squircle"] = squircle;
  return out;
};

// `mark` has no base value of its own (it is `primary` until a brand sets it): handled apart.
type ColorKey = Exclude<
  keyof KapiThemeColors,
  "font" | "fontHeading" | "fontMono" | "textSize" | "lineHeight" | "mark"
>;
type Resolved = Record<ColorKey, string>;

/* The ten defaults, copied from `tokens.css`. A test compares them with `@kapiuara/tokens`. */
const BASE_COLORS: Record<"light" | "dark", Resolved> = {
  light: {
    bg: "#f4f2fb",
    card: "#ffffff",
    line: "#ece8f7",
    primary: "#6c4fdf",
    ink: "#342f4a",
    success: "#137a44",
    info: "#1b649f",
    warning: "#9a580b",
    danger: "#b02240"
  },
  dark: {
    bg: "#1e1c29",
    card: "#292636",
    line: "#3f3c51",
    primary: "#967ff2",
    ink: "#ece9f7",
    success: "#4ec98a",
    info: "#6bb6ef",
    warning: "#e0a44e",
    danger: "#f06a8a"
  }
};

const COLOR_KEYS = Object.keys(BASE_COLORS.light) as ColorKey[];

/** Minimum contrast an active indicator keeps on the page and the card (WCAG 1.4.11, non-text). */
const INDICATOR_MIN_CONTRAST = 3;

/** Minimum contrast the ink ramp keeps against every surface that carries text. */
const INK_RAMP_MIN_CONTRAST = 4.5;

/*
 * Minimum contrast the border of a CONTROL keeps against the surfaces it sits on. A control's
 * border is not decoration: it is the only sign that there is something there to operate, so WCAG
 * 1.4.11 asks 3:1 for it, not the 4.5:1 of text. `--kapi-border` cannot serve here — it is derived
 * to separate surfaces (cards, dividers), where 1.2:1 is plenty and anything stronger would draw
 * lines the design does not want.
 */
const CONTROL_BORDER_MIN_CONTRAST = 3;

/* How far each step of the ink ramp travels from `ink` toward `bg`, in percent of `bg`. The cap by
   contrast can only reduce these. */
const INK_RAMP_STEPS = {
  "--kapi-ink-2": 12,
  "--kapi-ink-3": 22,
  "--kapi-muted": 28,
  "--kapi-muted-2": 32
} as const;

const WHITE: KapiRgbColor = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: KapiRgbColor = { r: 0, g: 0, b: 0, a: 1 };
const NEAR_BLACK: KapiRgbColor = { r: 15, g: 13, b: 23, a: 1 };
const FG_CANDIDATES: readonly [KapiRgbColor, ...KapiRgbColor[]] = [WHITE, NEAR_BLACK];

const SEMANTIC = ["success", "info", "warning", "danger"] as const;

const opaque = (color: KapiRgbColor): KapiRgbColor => ({ ...color, a: 1 });

/** The page and card colors a scheme ships with, for code that needs them without a DOM. */
/** kapiuara's own page, card, line and ink for a scheme: what `tintedNeutrals` re-hues. */
export const baseNeutrals = (
  scheme: "light" | "dark"
): { bg: string; card: string; line: string; ink: string } => {
  const { bg, card, line, ink } = BASE_COLORS[scheme];
  return { bg, card, line, ink };
};

export const baseSurfaces = (scheme: "light" | "dark"): { bg: string; card: string } => ({
  bg: BASE_COLORS[scheme].bg,
  card: BASE_COLORS[scheme].card
});

/**
 * The tinted background, border and ink-on-solid of a semantic color. One rule for the four states
 * `deriveTheme` emits and for the families an app registers (`resolveToneFamilies`), so the two can
 * never drift: a custom family looks like it belongs next to `success` and `danger`.
 */
export const deriveStateRamp = (
  solid: KapiRgbColor,
  card: KapiRgbColor,
  dark: boolean
): { bg: KapiRgbColor; border: KapiRgbColor; fg: KapiRgbColor } => ({
  bg: mixColors(solid, card, dark ? 16 : 12),
  border: mixColors(solid, card, dark ? 35 : 28),
  fg: readableForeground(solid, FG_CANDIDATES)
});

/** Walks `ink` toward `bg` as far as `requested` percent, stopping early where any surface would
 * fall under the minimum contrast. If `ink` itself is already under it, returns `ink`. */
const toward = (
  ink: KapiRgbColor,
  bg: KapiRgbColor,
  requested: number,
  surfaces: KapiRgbColor[]
): KapiRgbColor => {
  for (let pct = requested; pct > 0; pct--) {
    const candidate = mixColors(bg, ink, pct);
    if (surfaces.every((s) => contrastRatio(candidate, s) >= INK_RAMP_MIN_CONTRAST)) return candidate;
  }
  return ink;
};

/**
 * The border of a control, pulled from the decorative border toward `ink` only as far as it needs
 * to clear 3:1 on every surface it can sit on. Walking from the decorative value (instead of
 * picking a fixed gray) keeps it in the theme's own hue, so a warm or tinted theme gets a warm
 * control border rather than a foreign gray dropped on top.
 */
const controlBorder = (border: KapiRgbColor, ink: KapiRgbColor, surfaces: KapiRgbColor[]): KapiRgbColor => {
  for (let pct = 100; pct >= 0; pct--) {
    // Rounded to whole channels before measuring: the token is written as hex, and on a dark surface
    // the rounding alone moved a candidate that measured 3.00 down to 2.98.
    const mixed = mixColors(border, ink, pct);
    const candidate = { ...mixed, r: Math.round(mixed.r), g: Math.round(mixed.g), b: Math.round(mixed.b) };
    if (surfaces.every((s) => contrastRatio(candidate, s) >= CONTROL_BORDER_MIN_CONTRAST)) return candidate;
  }
  return ink;
};

const rgba = (color: KapiRgbColor, alpha: number): string =>
  `rgba(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)}, ${alpha})`;

/**
 * Derives the override map for a user theme. Colors that are unset or can't be parsed fall back
 * to the base theme's for the math; alpha is ignored (colors are treated as opaque). The values
 * the user set are echoed back as tokens.
 *
 * Derived tokens are emitted PER FAMILY, only when an input they depend on was actually set,
 * because emitting more overwrites hand-tuned values the user never asked to change (setting just
 * the accent must touch nothing but `--kapi-primary`, as `accent` does today):
 *  - surfaces (`surface`, `soft`, `border`, `divider`, `tab`, `sk-base`, `sk-shine`): `bg`, `card` or `line`;
 *  - ink ramp (`ink-2`, `ink-3`, `muted`, `muted-2`) and neutral (`neutral` + `-bg`/`-border`/`-fg`, which
 *    follow `muted-2`): `ink`, or any surface input (the contrast cap depends on the surfaces);
 *  - each state (`success`/`info`/`warning`/`danger` with `-bg`, `-border`, `-fg`): that state's color;
 *  - `--kapi-primary-fg`: `primary`;
 *  - tooltip (`tip-bg`, `tip-fg`): `ink`; scrims (`scrim*`, `edge-shade`): `ink` on a light base (on a dark
 *    base they are neutral black and equal the base theme's, so they are never emitted).
 *
 * The ink ramp is capped by contrast: each step lightens toward the background, but stops where
 * it would drop under 4.5:1 against any surface that carries text. That cap is what makes a user
 * theme safe to ship.
 */
export const deriveTheme = (theme: KapiCustomTheme): Partial<Record<`--kapi-${string}`, string>> => {
  const defaults = BASE_COLORS[theme.base];
  const dark = theme.base === "dark";
  const out: Partial<Record<KapiTokenName, string>> = {};

  const color = {} as Record<ColorKey, KapiRgbColor>;
  const set = new Set<ColorKey>();
  for (const key of COLOR_KEYS) {
    const parsed = theme.colors[key] === undefined ? null : parseColor(theme.colors[key] as string);
    if (parsed) {
      set.add(key);
      out[`--kapi-${key}` as KapiTokenName] = formatHex(parsed);
    }
    color[key] = opaque(parsed ?? (parseColor(defaults[key]) as KapiRgbColor));
  }
  const font = theme.colors.font?.trim();
  if (font) out["--kapi-font"] = font;
  const fontHeading = theme.colors.fontHeading?.trim();
  if (fontHeading) out["--kapi-font-heading"] = fontHeading;
  const fontMono = theme.colors.fontMono?.trim();
  if (fontMono) out["--kapi-font-mono"] = fontMono;
  // Not tokens of `@kapiuara/tokens` on purpose: with no value the root must INHERIT the page's size
  // (`var(--kapi-text-size, inherit)` in kapi.css), and a token always has one.
  const textSize = theme.colors.textSize?.trim();
  if (textSize) out["--kapi-text-size" as KapiTokenName] = textSize;
  const lineHeight = theme.colors.lineHeight?.trim();
  if (lineHeight) out["--kapi-text-lh" as KapiTokenName] = lineHeight;
  if (theme.radii) Object.assign(out, deriveRadii(theme.radii));

  const { bg, card, line, ink } = color;
  const hex = (c: KapiRgbColor): string => formatHex(c);
  const surfacesSet = set.has("bg") || set.has("card") || set.has("line");
  const rampSet = surfacesSet || set.has("ink");

  // Surfaces.
  const surface = mixColors(bg, card, 60);
  const soft = mixColors(bg, card, 30);
  const border = mixColors(line, ink, 92);
  const tab = mixColors(bg, ink, 96);
  if (surfacesSet) {
    out["--kapi-surface"] = hex(surface);
    out["--kapi-soft"] = hex(soft);
    out["--kapi-border"] = hex(border);
    out["--kapi-border-control"] = hex(controlBorder(border, ink, [card, bg, surface]));
    out["--kapi-divider"] = hex(mixColors(line, card, 50));
    out["--kapi-tab"] = hex(tab);
    out["--kapi-sk-base"] = hex(mixColors(bg, ink, 94));
    out["--kapi-sk-shine"] = hex(dark ? border : mixColors(card, bg, 50));
  }

  // Ink ramp, capped against every surface that carries text.
  const textSurfaces = [bg, card, surface, soft, tab];
  const ramp = {} as Record<keyof typeof INK_RAMP_STEPS, KapiRgbColor>;
  for (const [name, pct] of Object.entries(INK_RAMP_STEPS) as [keyof typeof INK_RAMP_STEPS, number][]) {
    ramp[name] = toward(ink, bg, pct, textSurfaces);
    if (rampSet) out[name] = hex(ramp[name]);
  }

  // Foreground of the solid brand color.
  if (set.has("primary")) out["--kapi-primary-fg"] = hex(readableForeground(color.primary, FG_CANDIDATES));

  // Brand mark: as given. The indicator takes it only where it reaches 3:1 (non-text) on the page and
  // the card; otherwise it stays on the action colour, which the tokens already point to.
  const markSeed = theme.colors.mark === undefined ? null : parseColor(theme.colors.mark);
  if (markSeed) {
    const mark = opaque(markSeed);
    out["--kapi-mark"] = hex(mark);
    const reads = Math.min(contrastRatio(mark, bg), contrastRatio(mark, card)) >= INDICATOR_MIN_CONTRAST;
    out["--kapi-indicator"] = reads ? hex(mark) : "var(--kapi-primary)";
  }

  // Semantic families: tinted background, border and the ink that sits on the SOLID color.
  const families: [string, KapiRgbColor][] = SEMANTIC.filter((name) => set.has(name)).map((name) => [
    name,
    color[name]
  ]);
  if (rampSet) families.push(["neutral", ramp["--kapi-muted-2"]]);
  for (const [name, solid] of families) {
    const stateRamp = deriveStateRamp(solid, card, dark);
    out[`--kapi-${name}-bg` as KapiTokenName] = hex(stateRamp.bg);
    out[`--kapi-${name}-border` as KapiTokenName] = hex(stateRamp.border);
    out[`--kapi-${name}-fg` as KapiTokenName] = hex(stateRamp.fg);
  }
  if (rampSet) out["--kapi-neutral"] = hex(ramp["--kapi-muted-2"]);

  // Tooltip: the inverted surface is the ink itself.
  if (set.has("ink")) {
    out["--kapi-tip-bg"] = hex(ink);
    out["--kapi-tip-fg"] = hex(readableForeground(ink, FG_CANDIDATES));
  }

  // Scrims: a darkened ink on light themes, neutral black on dark ones.
  const scrim = dark ? BLACK : mixColors(ink, BLACK, 60);
  const alphas = dark
    ? { base: 0.55, soft: 0.3, tour: 0.65, drawer: 0.55, cmdk: 0.55, strong: 0.7, edge: 0.35 }
    : { base: 0.42, soft: 0.2, tour: 0.55, drawer: 0.45, cmdk: 0.36, strong: 0.6, edge: 0.06 };
  if (set.has("ink") && !dark) {
    out["--kapi-scrim"] = rgba(scrim, alphas.base);
    out["--kapi-scrim-soft"] = rgba(scrim, alphas.soft);
    out["--kapi-scrim-tour"] = rgba(scrim, alphas.tour);
    out["--kapi-scrim-drawer"] = rgba(scrim, alphas.drawer);
    out["--kapi-scrim-cmdk"] = rgba(scrim, alphas.cmdk);
    out["--kapi-scrim-strong"] = rgba(scrim, alphas.strong);
    out["--kapi-edge-shade"] = rgba(scrim, alphas.edge);
  }

  // Data palette. Slot 1 is `var(--kapi-primary)` in the base theme, so a theme that only sets its
  // brand already moves it; an explicit palette wins over that. An entry that does not parse is
  // skipped and KEEPS its slot: closing the gap would silently recolor the series after it, which
  // is the one thing a fixed order exists to prevent. Nothing is judged here — a palette whose
  // slots collide under colour blindness is still emitted, and `checkSeriesPalette` is what
  // reports it, the same way the contrast report surfaces unreadable text instead of hiding it.
  theme.series?.slice(0, SERIES_SLOTS).forEach((value, i) => {
    const parsed = parseColor(value);
    if (parsed) out[`--kapi-series-${i + 1}` as KapiTokenName] = formatHex(parsed);
  });

  return out;
};
