// The neutrals of a scheme (page, card, line, ink) re-hued with a system's accent. Pure: the root
// wiring (`composeBrandTheme`) calls it for the neutrals nobody pinned.
import { formatHex, parseColor } from "./colorLogic";
import { fromOklab, inSrgbGamut, toOklab } from "./dataColorLogic";
import { baseNeutrals } from "./themeDeriveLogic";

/** The neutrals the tint fills, in the order the brand theme names them. */
export const TINTED_NEUTRAL_KEYS = ["bg", "card", "line", "ink"] as const;

/** One tinted colour per neutral, as `#rrggbb`. */
export type KapiTintedNeutrals = Record<(typeof TINTED_NEUTRAL_KEYS)[number], string>;

/**
 * Below this OKLab chroma a seed has no usable hue (a grey): the neutrals come out plain grey
 * instead of taking a hue that is only rounding noise.
 */
const GREY_SEED_CHROMA = 0.004;

/**
 * kapiuara's own neutrals for `scheme`, each one keeping its OKLab lightness and chroma and taking
 * the hue of `seed`. The tint stays as faint as kapiuara's (a lilac page for a violet system, a
 * peach one for an orange system) and the contrast between page, card, line and ink is the same,
 * because lightness does not move. A seed with the hue of kapiuara's neutrals gives them back.
 *
 * A grey seed gives plain greys; a white card (no chroma) stays white. When the new hue does not
 * fit the sRGB gamut at that lightness, the chroma is brought in until it does. `null` for a seed
 * that is not a colour.
 */
export const tintedNeutrals = (seed: string, scheme: "light" | "dark"): KapiTintedNeutrals | null => {
  const parsed = parseColor(seed);
  if (!parsed) return null;
  const lab = toOklab({ ...parsed, a: 1 });
  const grey = Math.hypot(lab.a, lab.b) < GREY_SEED_CHROMA;
  const hue = Math.atan2(lab.b, lab.a);
  const base = baseNeutrals(scheme);
  const out = {} as KapiTintedNeutrals;
  for (const key of TINTED_NEUTRAL_KEYS) {
    const own = toOklab(parseColor(base[key]) ?? { r: 0, g: 0, b: 0, a: 1 });
    let chroma = grey ? 0 : Math.hypot(own.a, own.b);
    let next = { l: own.l, a: chroma * Math.cos(hue), b: chroma * Math.sin(hue) };
    while (chroma > 0.0005 && !inSrgbGamut(next)) {
      chroma *= 0.9;
      next = { l: own.l, a: chroma * Math.cos(hue), b: chroma * Math.sin(hue) };
    }
    out[key] = formatHex(fromOklab(next));
  }
  return out;
};
