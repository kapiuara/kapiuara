// Pure color math for data palettes: OKLab, colour-vision-deficiency simulation and the
// perceptual distance the categorical palette is held to. No DOM, no dependencies.
//
// Why this is not in `colorLogic.ts`: that module answers "can text be read on this surface"
// (WCAG luminance and contrast). This one answers "can two marks be told apart", which needs a
// perceptually uniform space and a model of how colour blindness collapses hues. Different
// question, different math, same purity.
//
// Sources, spelled out because the constants are not guessable:
//  - OKLab transform: Björn Ottosson's sRGB->OKLab matrices (the `cbrt` LMS form below).
//  - CVD simulation: Machado, Oliveira & Fernandes (2009), severity 1.0, applied in LINEAR sRGB.
//  - Distance: euclidean in OKLab, ×100, which is the scale the thresholds are written in.
//
// Note the linearization: `colorLogic.toLinear` uses the WCAG 2.1 threshold (0.03928) because
// that is what the contrast formula specifies. OKLab uses the standard sRGB one (0.04045). They
// differ only in the near-black corner, but mixing them makes the numbers unreproducible, so
// each module keeps the one its own spec names.
import type { KapiRgbColor } from "./colorLogic";

/** A color in OKLab: `l` 0-1 on the lightness axis, `a`/`b` the opponent axes around 0. */
export type KapiOklab = {
  /** Perceptual lightness, 0 (black) to 1 (white). */
  l: number;
  /** Green (negative) to red (positive). */
  a: number;
  /** Blue (negative) to yellow (positive). */
  b: number;
};

/** The three dichromacies the palette gate simulates. */
export type KapiCvdKind = "protan" | "deutan" | "tritan";

type Linear = readonly [number, number, number];

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Standard sRGB transfer function (not the WCAG variant): channel 0-255 to linear 0-1. */
const toLinearSrgb = (channel: number): number => {
  const c = clamp01(channel / 255);
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Inverse of `toLinearSrgb`: linear 0-1 back to a 0-255 channel. */
const fromLinearSrgb = (value: number): number => {
  const c = clamp01(value);
  return (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255;
};

const linearOf = (color: KapiRgbColor): Linear => [
  toLinearSrgb(color.r),
  toLinearSrgb(color.g),
  toLinearSrgb(color.b)
];

/** Machado, Oliveira & Fernandes (2009) severity-1.0 matrices, over linear sRGB. */
const MACHADO: Record<KapiCvdKind, readonly Linear[]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998]
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881]
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039]
  ]
};

const simulateLinear = ([r, g, b]: Linear, kind: KapiCvdKind): Linear => {
  const m = MACHADO[kind] as readonly [Linear, Linear, Linear];
  const row = (i: 0 | 1 | 2): number =>
    clamp01((m[i][0] as number) * r + (m[i][1] as number) * g + (m[i][2] as number) * b);
  return [row(0), row(1), row(2)];
};

const oklabOfLinear = ([r, g, b]: Linear): KapiOklab => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  };
};

/** Converts an sRGB color to OKLab. Alpha is ignored: flatten it over its background first. */
export const toOklab = (color: KapiRgbColor): KapiOklab => oklabOfLinear(linearOf(color));

/**
 * OKLab back to opaque sRGB. A colour outside the sRGB gamut has its channels clamped: callers that
 * care (`tintedNeutrals`) bring the chroma in first.
 */
export const fromOklab = ({ l, a, b }: KapiOklab): KapiRgbColor => {
  const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinearSrgb(4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1),
    g: fromLinearSrgb(-1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1),
    b: fromLinearSrgb(-0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1),
    a: 1
  };
};

/** Whether an OKLab colour falls inside the sRGB gamut (with a small tolerance for rounding). */
export const inSrgbGamut = ({ l, a, b }: KapiOklab): boolean => {
  const l1 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m1 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s1 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l1 - 3.3077115913 * m1 + 0.2309699292 * s1,
    -1.2684380046 * l1 + 2.6097574011 * m1 - 0.3413193965 * s1,
    -0.0041960863 * l1 - 0.7034186147 * m1 + 1.707614701 * s1
  ].every((c) => c >= -1e-4 && c <= 1 + 1e-4);
};

/**
 * How a color is seen with one of the three dichromacies, back in sRGB. For a distance use
 * `cvdDeltaE`, which stays in linear space and does not pay the rounding of this round trip.
 */
export const simulateCvd = (color: KapiRgbColor, kind: KapiCvdKind): KapiRgbColor => {
  const [r, g, b] = simulateLinear(linearOf(color), kind);
  return { r: fromLinearSrgb(r), g: fromLinearSrgb(g), b: fromLinearSrgb(b), a: color.a };
};

/** Euclidean distance in OKLab, ×100: the scale the palette thresholds are written in. */
export const oklabDeltaE = (a: KapiRgbColor, b: KapiRgbColor): number => {
  const x = toOklab(a);
  const y = toOklab(b);
  return 100 * Math.hypot(x.l - y.l, x.a - y.a, x.b - y.b);
};

/** `oklabDeltaE` as seen with one of the three dichromacies. */
export const cvdDeltaE = (a: KapiRgbColor, b: KapiRgbColor, kind: KapiCvdKind): number => {
  const x = oklabOfLinear(simulateLinear(linearOf(a), kind));
  const y = oklabOfLinear(simulateLinear(linearOf(b), kind));
  return 100 * Math.hypot(x.l - y.l, x.a - y.a, x.b - y.b);
};
