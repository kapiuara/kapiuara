// Browser-only reading of the colors the theme finally paints. Separate from ThemeEditor.tsx so
// that file only exports components.
import { parseColor } from "@kapiuara/ui";

/** Reads the final color of each token from the browser. Injectable so tests can fake it. */
export type ResolveTokenColors = (host: HTMLElement, names: readonly string[]) => Record<string, string>;

let canvasContext: CanvasRenderingContext2D | null | undefined;

/** Any CSS color the browser computed (`color(srgb …)`, `oklab(…)`) as `rgb()`, via a 1px canvas. */
const toRgb = (computed: string): string | null => {
  if (parseColor(computed)) return computed;
  if (canvasContext === undefined) {
    try {
      canvasContext = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    } catch {
      canvasContext = null;
    }
  }
  if (!canvasContext) return null;
  canvasContext.clearRect(0, 0, 1, 1);
  canvasContext.fillStyle = "#000";
  canvasContext.fillStyle = computed;
  canvasContext.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvasContext.getImageData(0, 0, 1, 1).data;
  return a === 255 ? `rgb(${r}, ${g}, ${b})` : null;
};

/**
 * Resolves each token to a plain color. `getPropertyValue` alone is not enough: for a custom
 * property it returns the DECLARED text, so a `color-mix(in srgb, var(--kapi-primary) 12%, …)`
 * comes back as that text and `checkThemeContrast` would skip it. Those are handed to a probe
 * element (`color: var(--token)`), whose computed `color` the browser does resolve. A token that
 * stays unresolved is left out of the map, never guessed.
 */
export const resolveTokenColors: ResolveTokenColors = (host, names) => {
  const root = host.closest<HTMLElement>(".kapi") ?? host;
  const rootStyle = getComputedStyle(root);
  const probe = document.createElement("span");
  probe.hidden = true;
  host.appendChild(probe);
  const out: Record<string, string> = {};
  try {
    for (const name of names) {
      const declared = rootStyle.getPropertyValue(name).trim();
      if (!declared) continue;
      if (parseColor(declared)) {
        out[name] = declared;
      } else if (declared.includes("color-mix(") || declared.includes("var(")) {
        probe.style.color = `var(${name})`;
        const rgb = toRgb(getComputedStyle(probe).color);
        if (rgb) out[name] = rgb;
      }
    }
  } finally {
    probe.remove();
  }
  return out;
};
