import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor, type KapiRgbColor } from "../../hooks/colorLogic";
import { fromOklab, oklabDeltaE, toOklab } from "../../hooks/dataColorLogic";
import { checkSequentialRamp, enforcedCvdDeltaE } from "../../hooks/seriesPaletteLogic";
import { ordinalSeriesColor } from "./barOrdinalLogic";

/* The ramp is a CSS string, so the gate resolves THAT string against the published tokens, in both
   themes, and measures the colors it gives. Moving a token or a weight is measured here. */
const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../../../tokens/tokens.css"),
  "utf8"
);
const DARK_AT = css.search(/^\.kapi\[data-theme="dark"\] \{/m);
const BLOCKS = { light: css.slice(0, DARK_AT), dark: css.slice(DARK_AT) };
type Theme = keyof typeof BLOCKS;

const token = (theme: Theme, name: string): string => {
  const find = (block: string) => new RegExp(`^\\s*${name}:\\s*([^;]+);`, "m").exec(block)?.[1]?.trim();
  const value = find(BLOCKS[theme]) ?? find(BLOCKS.light);
  expect(value, `${name} (${theme})`).toBeDefined();
  return value as string;
};

const MIX = /^color-mix\(in oklab, (var\([^)]+\)) ([\d.]+)%, (.+)\)$/;

/** Resolves `var()` and `color-mix(in oklab, A p%, B)` the way the browser does. */
const resolve = (theme: Theme, value: string): KapiRgbColor => {
  const mix = MIX.exec(value);
  if (mix) {
    const a = toOklab(resolve(theme, mix[1]!));
    const b = toOklab(resolve(theme, mix[3]!));
    const p = Number(mix[2]) / 100;
    const at = (k: "l" | "a" | "b") => a[k] * p + b[k] * (1 - p);
    return fromOklab({ l: at("l"), a: at("a"), b: at("b") });
  }
  const ref = /^var\((--kapi-[a-z0-9-]+)\)$/.exec(value);
  if (ref) return resolve(theme, token(theme, ref[1]!));
  const color = parseColor(value);
  expect(color, value).not.toBeNull();
  return color as KapiRgbColor;
};

const ramp = (theme: Theme, count: number) =>
  Array.from({ length: count }, (_, i) => resolve(theme, ordinalSeriesColor(i, count)));
const worst = (colors: KapiRgbColor[], distance: (a: KapiRgbColor, b: KapiRgbColor) => number) =>
  Math.min(...colors.slice(1).map((color, i) => distance(colors[i]!, color)));

const CASES = (["light", "dark"] as const).flatMap((theme) =>
  [2, 3, 4, 5, 6, 7, 8].map((count) => [theme, count] as const)
);

describe("ordinal ramp", () => {
  it.each(CASES)("%s, %i steps: one hue, always away from the surface, every step apart", (theme, count) => {
    const colors = ramp(theme, count);
    // The gate of the published sequential ramp: monotone, ΔL ≥ 0.06 and a single hue. It reads from
    // light to dark; on the dark surface the scale goes the other way.
    const lightFirst = theme === "light" ? colors : [...colors].reverse();
    expect(checkSequentialRamp(lightFirst).map((issue) => issue.detail)).toEqual([]);
    expect(worst(colors, oklabDeltaE)).toBeGreaterThanOrEqual(6);
    expect(worst(colors, enforcedCvdDeltaE)).toBeGreaterThanOrEqual(6);
  });

  it.each(CASES)(
    "%s, %i steps: every step is seen on the surface, and so is the value plate",
    (theme, count) => {
      // The value sits on a plate of the chart surface, so this is also the plate against its segment.
      const surface = resolve(theme, "var(--kapi-chart-surface)");
      for (const color of ramp(theme, count)) expect(contrastRatio(color, surface)).toBeGreaterThanOrEqual(2);
    }
  );

  it.each(["light", "dark"] as const)(
    "%s: the value and the legend read AA on what is behind them",
    (theme) => {
      const ink = resolve(theme, "var(--kapi-ink-3)");
      expect(contrastRatio(ink, resolve(theme, "var(--kapi-chart-surface)"))).toBeGreaterThanOrEqual(4.5);
    }
  );

  it("is made of tokens only", () => {
    expect(ordinalSeriesColor(0, 5)).toMatch(
      /var\(--kapi-primary\).*var\(--kapi-chart-surface\).*var\(--kapi-ink\)/
    );
    expect(ordinalSeriesColor(2, 5)).not.toMatch(/#|rgb/);
  });

  it("gives a single series a color instead of dividing by zero", () => {
    expect(ordinalSeriesColor(0, 1)).not.toContain("NaN");
  });
});
