// Pure color math: parsing, WCAG 2.1 relative luminance and contrast, sRGB mixing.
// No DOM, no dependencies. Alpha is parsed but ignored by luminance and contrast: callers that
// care about translucency must flatten the color over its background first.

/** An sRGB color: channels 0-255 and alpha 0-1. */
export type KapiRgbColor = {
  /** Red channel, 0-255. */
  r: number;
  /** Green channel, 0-255. */
  g: number;
  /** Blue channel, 0-255. */
  b: number;
  /** Alpha, 0 (transparent) to 1 (opaque). */
  a: number;
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)`;
const RGB_FN = new RegExp(
  String.raw`^rgba?\(\s*(${NUMBER})(?:\s*,\s*|\s+)(${NUMBER})(?:\s*,\s*|\s+)(${NUMBER})` +
    String.raw`(?:\s*[,/]\s*(${NUMBER})(%?))?\s*\)$`,
  "i"
);

const fromHex = (digits: string): KapiRgbColor => {
  const full =
    digits.length === 3
      ? digits
          .split("")
          .map((c) => c + c)
          .join("")
      : digits;
  const channel = (i: number): number => parseInt(full.slice(i, i + 2), 16);
  return { r: channel(0), g: channel(2), b: channel(4), a: full.length === 8 ? channel(6) / 255 : 1 };
};

/**
 * Parses `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` and `rgba()` (comma or space separated, optional
 * alpha as number or percentage). Returns `null` for anything else; never throws.
 */
export const parseColor = (input: string): KapiRgbColor | null => {
  const text = input.trim();
  const hex = HEX.exec(text);
  if (hex) return fromHex(hex[1] as string);

  const fn = RGB_FN.exec(text);
  if (!fn) return null;
  const [r, g, b] = [fn[1], fn[2], fn[3]].map((v) => clamp(Number(v), 0, 255)) as [number, number, number];
  let a = 1;
  if (fn[4] !== undefined) a = clamp(fn[5] === "%" ? Number(fn[4]) / 100 : Number(fn[4]), 0, 1);
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a };
};

const toLinear = (channel: number): number => {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG 2.1 relative luminance, 0 (black) to 1 (white). Alpha is ignored. */
export const relativeLuminance = (color: KapiRgbColor): number =>
  0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b);

/** WCAG 2.1 contrast ratio, 1 (identical) to 21 (black on white). Symmetric in its arguments. */
export const contrastRatio = (a: KapiRgbColor, b: KapiRgbColor): number => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Mixes two colors in sRGB; `pct` (0-100) is how much of `a` goes in. Alpha is mixed too. */
export const mixColors = (a: KapiRgbColor, b: KapiRgbColor, pct: number): KapiRgbColor => {
  const t = clamp(pct, 0, 100) / 100;
  const mix = (x: number, y: number): number => x * t + y * (1 - t);
  return { r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b), a: mix(a.a, b.a) };
};

/** The candidate with the highest contrast against `background`; the first one wins a tie. */
export const readableForeground = (
  background: KapiRgbColor,
  candidates: readonly [KapiRgbColor, ...KapiRgbColor[]]
): KapiRgbColor => {
  let best = candidates[0];
  let bestRatio = contrastRatio(background, best);
  for (const candidate of candidates.slice(1)) {
    const ratio = contrastRatio(background, candidate);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
};

/** Formats a color as lowercase `#rrggbb` (channels rounded; alpha dropped). */
export const formatHex = (color: KapiRgbColor): string =>
  "#" +
  [color.r, color.g, color.b]
    .map((c) =>
      Math.round(clamp(c, 0, 255))
        .toString(16)
        .padStart(2, "0")
    )
    .join("");
