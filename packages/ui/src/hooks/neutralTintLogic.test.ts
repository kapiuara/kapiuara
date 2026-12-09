import { describe, expect, it } from "vitest";
import { KAPI_ACCENTS } from "./accentLogic";
import { contrastRatio, parseColor, type KapiRgbColor } from "./colorLogic";
import { fromOklab, oklabDeltaE, toOklab } from "./dataColorLogic";
import { tintedNeutrals, TINTED_NEUTRAL_KEYS, type KapiTintedNeutrals } from "./neutralTintLogic";
import { tokens, tokensDark } from "@kapiuara/tokens";

const tint = (seed: string, scheme: "light" | "dark"): KapiTintedNeutrals => {
  const out = tintedNeutrals(seed, scheme);
  if (!out) throw new Error(`no tint for ${seed}`);
  return out;
};
const rgb = (hex: string): KapiRgbColor => parseColor(hex) as KapiRgbColor;
const hue = (hex: string): number => {
  const { a, b } = toOklab(rgb(hex));
  return (Math.atan2(b, a) * 180) / Math.PI;
};
const chroma = (hex: string): number => {
  const { a, b } = toOklab(rgb(hex));
  return Math.hypot(a, b);
};
const BASE = {
  light: {
    bg: tokens["--kapi-bg"],
    card: tokens["--kapi-card"],
    line: tokens["--kapi-line"],
    ink: tokens["--kapi-ink"]
  },
  dark: {
    bg: tokensDark["--kapi-bg"] as string,
    card: tokensDark["--kapi-card"] as string,
    line: tokensDark["--kapi-line"] as string,
    ink: tokensDark["--kapi-ink"] as string
  }
} as const;

describe("fromOklab", () => {
  it.each(["#f4f2fb", "#1e1c29", "#ef6c00", "#ffffff", "#000000"])("round-trips %s", (hex) => {
    expect(oklabDeltaE(fromOklab(toOklab(rgb(hex))), rgb(hex))).toBeLessThan(0.5);
  });
});

describe("tintedNeutrals", () => {
  it("tints the four neutrals of each scheme", () => {
    expect(TINTED_NEUTRAL_KEYS).toEqual(["bg", "card", "line", "ink"]);
  });

  it.each(["light", "dark"] as const)(
    "a seed with the hue of kapiuara's own neutrals gives kapiuara's own neutrals (%s)",
    (scheme) => {
      const out = tint(BASE[scheme].bg, scheme);
      for (const key of TINTED_NEUTRAL_KEYS)
        expect(oklabDeltaE(rgb(out[key]), rgb(BASE[scheme][key]))).toBeLessThan(1.5);
    }
  );

  it.each(Object.entries(KAPI_ACCENTS))(
    "keeps the lightness of each neutral and takes the hue of %s",
    (_, seed) => {
      for (const scheme of ["light", "dark"] as const) {
        const out = tint(seed, scheme);
        for (const key of TINTED_NEUTRAL_KEYS) {
          expect(Math.abs(toOklab(rgb(out[key])).l - toOklab(rgb(BASE[scheme][key])).l)).toBeLessThan(0.01);
          if (chroma(out[key]) > 0.008) {
            const delta = Math.abs(((hue(out[key]) - hue(seed) + 540) % 360) - 180);
            expect(delta).toBeLessThan(6);
          }
        }
      }
    }
  );

  it("leaves the white light card white", () => {
    expect(tint(KAPI_ACCENTS.orange, "light").card).toBe("#ffffff");
  });

  it("gives plain greys for a seed with no hue", () => {
    const out = tint("#808080", "light");
    expect(chroma(out.bg)).toBeLessThan(0.002);
    expect(chroma(out.ink)).toBeLessThan(0.002);
  });

  it("returns #rrggbb strings and nothing for an unreadable seed", () => {
    const out = tint(KAPI_ACCENTS.teal, "dark");
    for (const key of TINTED_NEUTRAL_KEYS) expect(out[key]).toMatch(/^#[0-9a-f]{6}$/);
    expect(tintedNeutrals("not-a-colour", "light")).toBeNull();
  });
});

describe("tintedNeutrals: legibility", () => {
  it.each(Object.entries(KAPI_ACCENTS))("keeps the ink at AA on the page and the card for %s", (_, seed) => {
    for (const scheme of ["light", "dark"] as const) {
      const out = tint(seed, scheme);
      expect(contrastRatio(rgb(out.ink), rgb(out.bg))).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(rgb(out.ink), rgb(out.card))).toBeGreaterThanOrEqual(7);
    }
  });
});
