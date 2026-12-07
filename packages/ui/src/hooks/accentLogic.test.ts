import { describe, expect, it } from "vitest";
import {
  ACCENT_MIN_CONTRAST,
  KAPI_ACCENTS,
  accentRoles,
  resolveAccent,
  type KapiAccentSurfaces
} from "./accentLogic";
import { contrastRatio, parseColor, readableForeground, type KapiRgbColor } from "./colorLogic";
import { baseSurfaces } from "./themeDeriveLogic";
import { EXAMPLE_INSTITUTIONS } from "../test/institutions";

const rgb = (hex: string): KapiRgbColor => parseColor(hex) as KapiRgbColor;

/* OKLab distance: the perceptual gap between two colours (≈0.02 is the smallest visible step). */
const lin = (c: number): number => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const oklab = (hex: string): [number, number, number] => {
  const p = rgb(hex);
  const [r, g, b] = [lin(p.r), lin(p.g), lin(p.b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
};
const distance = (a: string, b: string): number => {
  const [x, y] = [oklab(a), oklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

const WHITE = rgb("#ffffff");
const NEAR_BLACK = rgb("#0f0d17");

/* Every surface set a system can show the accent on: the base theme and each institution. */
const SURFACES: Array<[string, "light" | "dark", KapiAccentSurfaces]> = (["light", "dark"] as const).flatMap(
  (scheme) => [
    ["base", scheme, baseSurfaces(scheme)] as [string, "light" | "dark", KapiAccentSurfaces],
    ...Object.entries(EXAMPLE_INSTITUTIONS).map(([name, inst]) => {
      const colors = inst.brand[scheme] ?? baseSurfaces(scheme);
      return [name, scheme, { bg: colors.bg, card: colors.card }] as [
        string,
        "light" | "dark",
        KapiAccentSurfaces
      ];
    })
  ]
);

describe("KAPI_ACCENTS", () => {
  it("ships twelve named presets", () => {
    expect(Object.keys(KAPI_ACCENTS)).toHaveLength(12);
  });

  it.each(SURFACES)(
    "every preset reads (AA) on the %s surfaces in %s, and so does its label",
    (_, scheme, surfaces) => {
      for (const seed of Object.keys(KAPI_ACCENTS)) {
        const accent = rgb(resolveAccent(seed, scheme, surfaces) as string);
        expect(contrastRatio(accent, rgb(surfaces.card)), seed).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
        expect(contrastRatio(accent, rgb(surfaces.bg)), seed).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
        const label = readableForeground(accent, [WHITE, NEAR_BLACK]);
        expect(contrastRatio(accent, label), seed).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
      }
    }
  );

  it.each(SURFACES)(
    "any two presets stay visibly different on the %s surfaces in %s",
    (_, scheme, surfaces) => {
      const resolved = Object.keys(KAPI_ACCENTS).map(
        (k) => [k, resolveAccent(k, scheme, surfaces) as string] as const
      );
      for (let i = 0; i < resolved.length; i += 1) {
        for (let j = i + 1; j < resolved.length; j += 1) {
          const [a, b] = [resolved[i]!, resolved[j]!];
          expect(distance(a[1], b[1]), `${a[0]} / ${b[0]}`).toBeGreaterThanOrEqual(0.06);
        }
      }
    }
  );
});

describe("resolveAccent", () => {
  it("keeps a colour that already reads", () => {
    expect(resolveAccent("#1565c0", "light")).toBe("#1565c0");
  });

  it("darkens a light colour in the light scheme until it reaches AA against the page", () => {
    const out = resolveAccent("#ffd54f", "light") as string;
    expect(out).not.toBe("#ffd54f");
    const { bg, card } = baseSurfaces("light");
    expect(contrastRatio(rgb(out), rgb(bg))).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
    expect(contrastRatio(rgb(out), rgb(card))).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
  });

  it("lightens a dark colour in the dark scheme until it reaches AA against the card", () => {
    const out = resolveAccent("#0b2545", "dark") as string;
    expect(contrastRatio(rgb(out), rgb(baseSurfaces("dark").card))).toBeGreaterThanOrEqual(
      ACCENT_MIN_CONTRAST
    );
    // The label on the solid accent is the near-black ink: it has to read too.
    expect(contrastRatio(rgb(out), NEAR_BLACK)).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
  });

  it("measures against the surfaces it is given", () => {
    const navyDark = { bg: "#0b1626", card: "#13223a" };
    const out = resolveAccent("#1565c0", "dark", navyDark) as string;
    expect(contrastRatio(rgb(out), rgb(navyDark.card))).toBeGreaterThanOrEqual(ACCENT_MIN_CONTRAST);
  });

  it("resolves a preset name through its seed", () => {
    expect(resolveAccent("blue", "light")).toBe(resolveAccent(KAPI_ACCENTS.blue, "light"));
  });

  it("returns null for a colour it cannot read", () => {
    expect(resolveAccent("tomato", "light")).toBeNull();
    expect(resolveAccent("hsl(10 50% 50%)", "dark")).toBeNull();
  });

  it("reads the roles of one scheme out of an accent setting", () => {
    expect(accentRoles("teal", "dark")).toEqual({ action: "teal" });
    expect(accentRoles({ light: "#0b2545", dark: "#f2b705" }, "dark")).toEqual({ action: "#f2b705" });
    const roles = { action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" };
    expect(accentRoles(roles, "light")).toEqual({ action: "#0b2545", mark: "#f2b705" });
    expect(accentRoles({ mark: { light: "#111111", dark: "#eeeeee" } }, "dark")).toEqual({
      action: undefined,
      mark: "#eeeeee"
    });
  });
});
