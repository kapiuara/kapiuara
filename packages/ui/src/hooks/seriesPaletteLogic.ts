// The rules a data palette has to pass, as pure functions over colors. No DOM, no file system:
// the gate test feeds it the published tokens, and a theme editor can feed it a custom palette
// and show the same report, the way `buildContrastReport` already does for text contrast.
//
// The thresholds come from the dataviz method the palette was chosen with, not from taste:
//  - CVD separation: OKLab ΔE (×100) ≥ 8 between ADJACENT slots, measured on the worse of
//    protanopia and deutanopia. Between 6 and 8 it is only legal with a secondary encoding
//    (direct labels, texture, gaps), so the hard floor here is 8.
//  - Tritanopia is REPORTED, not enforced, and the reason is the LIGHT palette: it sits at 5.8
//    against the floor of 8, while the dark one clears it at 8.7. So it is not that eight hues
//    cannot do it — it is that the light surface does not leave room. The obligation this
//    creates, labelling the series, lives in the component, not in the palette.
//  - Normal vision: the worst adjacent pair ≥ 15, or two series read alike for everyone.
//  - Lightness band and chroma floor: outside them a slot reads as grey or sinks into the surface.
import type { KapiRgbColor } from "./colorLogic";
import { cvdDeltaE, oklabDeltaE, toOklab, type KapiCvdKind } from "./dataColorLogic";

/** Which theme a palette is being judged in: each one has its own lightness band. */
export type KapiPaletteTheme = "light" | "dark";

/** One rule a palette broke, named so the message can point at the slot. */
export type KapiPaletteIssue = {
  /** The rule that failed. */
  check: "cvd" | "normal" | "band" | "chroma" | "duplicate" | "monotone" | "step" | "hue";
  /** Human-readable detail: which slots, and by how much. */
  detail: string;
};

export const PALETTE_CVD_FLOOR = 8;
export const PALETTE_NORMAL_FLOOR = 15;
export const PALETTE_CHROMA_FLOOR = 0.1;
export const PALETTE_BAND: Record<KapiPaletteTheme, readonly [number, number]> = {
  light: [0.43, 0.77],
  dark: [0.48, 0.67]
};
export const RAMP_MIN_DELTA_L = 0.06;
export const RAMP_MAX_HUE_SPREAD = 30;

/** The two dichromacies the floor is measured on; tritanopia is reported separately. */
const ENFORCED: readonly KapiCvdKind[] = ["protan", "deutan"];

const pairs = <T>(items: readonly T[]): Array<readonly [T, T, number]> =>
  items.slice(1).map((item, i) => [items[i] as T, item, i] as const);

const show = (color: KapiRgbColor): string =>
  `rgb(${Math.round(color.r)} ${Math.round(color.g)} ${Math.round(color.b)})`;

/** The worst of protanopia and deutanopia for one pair: the number the floor applies to. */
export const enforcedCvdDeltaE = (a: KapiRgbColor, b: KapiRgbColor): number =>
  Math.min(...ENFORCED.map((kind) => cvdDeltaE(a, b, kind)));

/** Smallest tritanopia ΔE over the adjacent pairs. Informational: it does not fail a palette. */
export const tritanFloor = (colors: readonly KapiRgbColor[]): number =>
  colors.length < 2 ? Infinity : Math.min(...pairs(colors).map(([a, b]) => cvdDeltaE(a, b, "tritan")));

/** Every rule a categorical palette breaks, in slot order. Empty means it passes. */
export const checkSeriesPalette = (
  colors: readonly KapiRgbColor[],
  theme: KapiPaletteTheme
): KapiPaletteIssue[] => {
  const issues: KapiPaletteIssue[] = [];
  const [lo, hi] = PALETTE_BAND[theme];

  colors.forEach((color, i) => {
    const { l, a, b } = toOklab(color);
    const slot = i + 1;
    if (l < lo || l > hi) {
      issues.push({
        check: "band",
        detail: `slot ${slot} ${show(color)} tiene L ${l.toFixed(3)}, fuera de ${lo}–${hi}`
      });
    }
    const chroma = Math.hypot(a, b);
    if (chroma < PALETTE_CHROMA_FLOOR) {
      issues.push({
        check: "chroma",
        detail: `slot ${slot} ${show(color)} tiene croma ${chroma.toFixed(3)}, bajo ${PALETTE_CHROMA_FLOOR}: se lee gris`
      });
    }
  });

  const seen = new Map<string, number>();
  colors.forEach((color, i) => {
    const key = show(color);
    const first = seen.get(key);
    if (first !== undefined) {
      issues.push({ check: "duplicate", detail: `slot ${i + 1} repite el color del slot ${first}` });
    } else {
      seen.set(key, i + 1);
    }
  });

  for (const [a, b, i] of pairs(colors)) {
    const cvd = enforcedCvdDeltaE(a, b);
    if (cvd < PALETTE_CVD_FLOOR) {
      issues.push({
        check: "cvd",
        detail: `slots ${i + 1}–${i + 2} se juntan con daltonismo: ΔE ${cvd.toFixed(1)}, bajo ${PALETTE_CVD_FLOOR}`
      });
    }
    const normal = oklabDeltaE(a, b);
    if (normal < PALETTE_NORMAL_FLOOR) {
      issues.push({
        check: "normal",
        detail: `slots ${i + 1}–${i + 2} se juntan a ojo: ΔE ${normal.toFixed(1)}, bajo ${PALETTE_NORMAL_FLOOR}`
      });
    }
  }

  return issues;
};

/** Every rule a sequential ramp breaks, in step order. Empty means it passes. */
export const checkSequentialRamp = (colors: readonly KapiRgbColor[]): KapiPaletteIssue[] => {
  const issues: KapiPaletteIssue[] = [];

  for (const [a, b, i] of pairs(colors)) {
    const delta = toOklab(a).l - toOklab(b).l;
    if (delta <= 0) {
      issues.push({
        check: "monotone",
        detail: `el paso ${i + 2} no es más oscuro que el ${i + 1}: la rampa vuelve atrás`
      });
    } else if (delta < RAMP_MIN_DELTA_L) {
      issues.push({
        check: "step",
        detail: `pasos ${i + 1}–${i + 2} casi iguales: ΔL ${delta.toFixed(3)}, bajo ${RAMP_MIN_DELTA_L}`
      });
    }
  }

  const angles = colors.map((color) => {
    const { a, b } = toOklab(color);
    return (Math.atan2(b, a) * 180) / Math.PI;
  });
  if (angles.length > 1) {
    // El matiz es un círculo, así que `max - min` miente cruzando ±180°: 170° y -175° distan 15°
    // y esa resta da 345°. El spread es el mayor hueco entre ángulos consecutivos, restado de la
    // vuelta entera; el arco que queda es el que la rampa ocupa de verdad.
    const sorted = [...angles].sort((x, y) => x - y);
    const gaps = sorted.map((angle, i) =>
      i === 0
        ? (sorted[0] as number) + 360 - (sorted[sorted.length - 1] as number)
        : angle - (sorted[i - 1] as number)
    );
    const spread = 360 - Math.max(...gaps);
    if (spread >= RAMP_MAX_HUE_SPREAD) {
      issues.push({
        check: "hue",
        detail: `la rampa abre ${spread.toFixed(0)}° de matiz: es un arcoíris, no una escala`
      });
    }
  }

  return issues;
};
