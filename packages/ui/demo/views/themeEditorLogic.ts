// Pure helpers of the theme editor in the Configuración screen: the control table, the JSON
// export/import and the contrast report. No DOM here; the browser-only reading lives in
// ThemeEditor.tsx so everything below runs (and is tested) without a browser.
import { tokens, tokensDark } from "@kapiuara/tokens";
import {
  checkThemeContrast,
  formatHex,
  parseColor,
  type KapiFontKey,
  type KapiThemeColors,
  type KapiThemeContrastFailure,
  type KapiThemeRadii
} from "@kapiuara/ui";

/** The nine color controls of the editor, in display order. */
export const COLOR_FIELDS = [
  { key: "bg", label: "Fondo de la página" },
  { key: "card", label: "Tarjetas y paneles" },
  { key: "line", label: "Líneas y divisores" },
  { key: "primary", label: "Color de marca" },
  { key: "ink", label: "Texto principal" },
  { key: "success", label: "Éxito" },
  { key: "info", label: "Información" },
  { key: "warning", label: "Advertencia" },
  { key: "danger", label: "Peligro" }
] as const satisfies readonly { key: ColorKey; label: string }[];

// `fontHeading` se excluye junto con `font`: las dos son familias tipográficas, no colores, y el
// editor arma el nombre del token como `--kapi-${key}`, que para ellas no existe.
export type ColorKey = Exclude<
  keyof KapiThemeColors,
  "font" | "fontHeading" | "fontMono" | "textSize" | "lineHeight"
>;

export const COLOR_KEYS: readonly ColorKey[] = COLOR_FIELDS.map((f) => f.key);

export const FONT_OPTIONS: readonly { key: KapiFontKey; label: string }[] = [
  { key: "roboto", label: "Roboto" },
  { key: "system", label: "Sistema" }
];

const isFontKey = (value: unknown): value is KapiFontKey =>
  FONT_OPTIONS.some((option) => option.key === value);

/** What the repo's own theme paints for each of the nine colors (what an unset control shows). */
export const defaultColors = (theme: "light" | "dark"): Record<ColorKey, string> => {
  const out = {} as Record<ColorKey, string>;
  for (const key of COLOR_KEYS) {
    const name = `--kapi-${key}` as const;
    out[key] = (theme === "dark" ? tokensDark[name] : undefined) ?? tokens[name];
  }
  return out;
};

/* ----------------------------------------------------------------------------- radii ---- */

export type RadiusKey = keyof KapiThemeRadii;

/** One preset of a radius knob: the value it writes and the name it shows. */
export type RadiusPreset = { value: string; label: string };

/**
 * The four radius knobs, with the presets that make a theme a two-click job. Not free text on
 * purpose: the knobs derive a whole scale, and a preset is a value that is known to look coherent.
 */
export const RADIUS_FIELDS = [
  {
    key: "control",
    label: "Controles",
    help: "Campos, botones e insignias.",
    presets: [
      { value: "0px", label: "Recto" },
      { value: "6px", label: "Suave" },
      { value: "10px", label: "Normal" },
      { value: "16px", label: "Redondeado" },
      { value: "999px", label: "Pastilla" }
    ]
  },
  {
    key: "box",
    label: "Cajas",
    help: "Casillas y áreas de texto.",
    presets: [
      { value: "0px", label: "Recto" },
      { value: "6px", label: "Suave" },
      { value: "10px", label: "Normal" },
      { value: "16px", label: "Redondeado" },
      { value: "999px", label: "Pastilla" }
    ]
  },
  {
    key: "surface",
    label: "Superficies",
    help: "Tarjetas, tablas, modales y avisos.",
    presets: [
      { value: "0px", label: "Recto" },
      { value: "10px", label: "Suave" },
      { value: "18px", label: "Normal" },
      { value: "28px", label: "Muy redondeado" }
    ]
  },
  {
    key: "squircle",
    label: "Cuadrados",
    help: "Avatares y botones flotantes de lado fijo.",
    presets: [
      { value: "0%", label: "Cuadrado" },
      { value: "32%", label: "Squircle" },
      { value: "50%", label: "Círculo" }
    ]
  }
] as const satisfies readonly {
  key: RadiusKey;
  label: string;
  help: string;
  presets: readonly RadiusPreset[];
}[];

/* The same shapes the theme accepts: `control`/`box`/`surface` a px length, `squircle` px or percentage. */
const RADIUS_PATTERNS: Record<RadiusKey, RegExp> = {
  control: /^\d+(\.\d+)?px$/,
  box: /^\d+(\.\d+)?px$/,
  surface: /^\d+(\.\d+)?px$/,
  squircle: /^\d+(\.\d+)?(px|%)$/
};

/** What the repo's own theme paints for each knob (what an unset control shows). */
export const defaultRadii = (): Record<RadiusKey, string> => ({
  control: tokens["--kapi-radius-md"],
  box: tokens["--kapi-radius-box"],
  surface: tokens["--kapi-radius-surface"],
  squircle: tokens["--kapi-radius-squircle"]
});

/** The preset a value corresponds to, or `undefined` when it matches none (e.g. typed in the JSON). */
export const radiusPreset = (key: RadiusKey, value: string | undefined): RadiusPreset | undefined => {
  const field = RADIUS_FIELDS.find((f) => f.key === key);
  return (field?.presets as readonly RadiusPreset[] | undefined)?.find((p) => p.value === value?.trim());
};

/** `#rrggbb` for an `<input type="color">`, which accepts nothing else; `fallback` if unparseable. */
export const toInputHex = (value: string | undefined, fallback: string): string => {
  const parsed = value ? parseColor(value) : null;
  return parsed ? formatHex(parsed) : fallback;
};

/* ---------------------------------------------------------------- JSON export / import ---- */

/**
 * The JSON of a theme: the colors set so far, the font only when the person chose one, and the
 * radius knobs nested under `radii` only when at least one is set.
 */
export const serializeTheme = (
  colors: KapiThemeColors,
  font: KapiFontKey | null,
  radii: KapiThemeRadii = {}
): string => {
  const out: Record<string, unknown> = {};
  for (const key of COLOR_KEYS) {
    const value = colors[key];
    if (value) out[key] = value;
  }
  if (font) out.font = font;
  const knobs: KapiThemeRadii = {};
  for (const field of RADIUS_FIELDS) {
    const value = radii[field.key];
    if (value) knobs[field.key] = value;
  }
  if (Object.keys(knobs).length) out.radii = knobs;
  return JSON.stringify(out, null, 2);
};

export type ParsedTheme =
  | {
      ok: true;
      /** The nine colors, normalized to `#rrggbb`. Never carries `font`. */
      colors: Partial<Record<ColorKey, string>>;
      /** A font key, kept apart from the colors on purpose (see ThemeEditor.tsx). */
      font: KapiFontKey | null;
      /** The radius knobs under `radii`; `{}` when the file has none (older files stay valid). */
      radii: KapiThemeRadii;
      /** Keys the file carried that the editor doesn't know; dropped. */
      ignored: string[];
    }
  | { ok: false; error: string };

/** Validates a pasted/uploaded theme. All or nothing: one bad value rejects the whole file. */
export const parseThemeJson = (text: string): ParsedTheme => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "El texto no es un JSON válido." };
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { ok: false, error: "El JSON debe ser un objeto con los colores del tema." };
  }
  const record = data as Record<string, unknown>;
  const colors: Partial<Record<ColorKey, string>> = {};
  let font: KapiFontKey | null = null;
  const radii: KapiThemeRadii = {};
  const ignored: string[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (key === "font") {
      if (!isFontKey(value)) {
        return { ok: false, error: "La tipografía debe ser «roboto» o «system»." };
      }
      font = value;
    } else if (key === "radii") {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return {
          ok: false,
          error: "Los radios deben ser un objeto con «control», «box», «surface» o «squircle»."
        };
      }
      for (const [knob, raw] of Object.entries(value)) {
        const pattern = (RADIUS_PATTERNS as Partial<Record<string, RegExp>>)[knob];
        if (!pattern) {
          ignored.push(`radii.${knob}`);
        } else if (typeof raw !== "string" || !pattern.test(raw.trim())) {
          const hint = knob === "squircle" ? "usa un porcentaje o px, como 32% o 12px" : "usa px, como 10px";
          return { ok: false, error: `El valor de «radii.${knob}» no es una longitud válida (${hint}).` };
        } else {
          radii[knob as RadiusKey] = raw.trim();
        }
      }
    } else if ((COLOR_KEYS as readonly string[]).includes(key)) {
      const parsed = typeof value === "string" ? parseColor(value) : null;
      if (!parsed) return { ok: false, error: `El valor de «${key}» no es un color (usa #rrggbb).` };
      colors[key as ColorKey] = formatHex(parsed);
    } else {
      ignored.push(key);
    }
  }
  return { ok: true, colors, font, radii, ignored };
};

/* --------------------------------------------------------------------- contrast report ---- */

const STATES = ["primary", "success", "info", "warning", "danger"] as const;

/**
 * Every token `checkThemeContrast` reads. Kept here so the report can tell how many it could NOT
 * resolve: a report that says "all good" because it measured nothing is worse than no report.
 */
export const CONTRAST_TOKENS: readonly string[] = [
  "--kapi-ink",
  "--kapi-ink-2",
  "--kapi-ink-3",
  "--kapi-muted",
  "--kapi-muted-2",
  "--kapi-bg",
  "--kapi-card",
  "--kapi-surface",
  "--kapi-soft",
  ...STATES.flatMap((state) => [
    `--kapi-${state}`,
    `--kapi-${state}-fg`,
    ...(state === "primary" ? [] : [`--kapi-${state}-bg`])
  ]),
  "--kapi-neutral",
  "--kapi-neutral-fg",
  "--kapi-tip-fg",
  "--kapi-tip-bg"
];

const TOKEN_LABELS: Record<string, string> = {
  "--kapi-ink": "texto principal",
  "--kapi-ink-2": "texto secundario",
  "--kapi-ink-3": "texto terciario",
  "--kapi-muted": "texto atenuado",
  "--kapi-muted-2": "texto muy atenuado",
  "--kapi-bg": "fondo de la página",
  "--kapi-card": "tarjetas",
  "--kapi-surface": "superficie",
  "--kapi-soft": "superficie suave",
  "--kapi-primary": "color de marca",
  "--kapi-primary-fg": "texto sobre la marca",
  "--kapi-success": "éxito",
  "--kapi-success-bg": "fondo de éxito",
  "--kapi-success-fg": "texto sobre éxito",
  "--kapi-info": "información",
  "--kapi-info-bg": "fondo de información",
  "--kapi-info-fg": "texto sobre información",
  "--kapi-warning": "advertencia",
  "--kapi-warning-bg": "fondo de advertencia",
  "--kapi-warning-fg": "texto sobre advertencia",
  "--kapi-danger": "peligro",
  "--kapi-danger-bg": "fondo de peligro",
  "--kapi-danger-fg": "texto sobre peligro",
  "--kapi-neutral": "neutro",
  "--kapi-neutral-fg": "texto sobre neutro",
  "--kapi-tip-fg": "texto del tooltip",
  "--kapi-tip-bg": "fondo del tooltip"
};

/** Human name of a token for the report; the raw token name if it has none. */
export const tokenLabel = (token: string): string => TOKEN_LABELS[token] ?? token;

export type ContrastReport =
  /** Nothing measured yet (first paint, before the effect runs). */
  | { status: "pending" }
  /** No token could be resolved to a color: the environment can't compute them (e.g. jsdom). */
  | { status: "unavailable" }
  | {
      status: "measured";
      failures: KapiThemeContrastFailure[];
      /** Tokens that stayed unresolved; their pairs are NOT covered by `failures`. */
      unmeasured: number;
    };

/** Turns a map resolved by the browser into the report. Honest about what it couldn't measure. */
export const buildContrastReport = (resolved: Readonly<Record<string, string>>): ContrastReport => {
  const unmeasured = CONTRAST_TOKENS.filter((name) => !parseColor(resolved[name] ?? "")).length;
  if (unmeasured === CONTRAST_TOKENS.length) return { status: "unavailable" };
  return { status: "measured", failures: checkThemeContrast(resolved), unmeasured };
};

/** `4.5` -> `4,5`: the ratio as it reads in Spanish. */
export const formatRatio = (ratio: number): string => ratio.toFixed(2).replace(".", ",");
