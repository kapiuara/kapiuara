/*
 * The accent of the system on its navigation rail, the counterpart of `KapiAppBar accent` for the
 * systems whose frame has no top bar.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { resetMatchMedia, setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiNavRail } from "../navigation/KapiNavRail";
import { KapiRail } from "./KapiRail";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiRail.css"), "utf8");
const railOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi-rail") as HTMLElement;
const items = [
  { id: "a", label: "Uno", icon: null },
  { id: "b", label: "Dos", icon: null, pinned: "end" as const }
];

/** Declarations of every rule whose selector contains all the given pieces. */
const rule = (...pieces: string[]): string =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector]) => pieces.every((piece) => selector!.includes(piece)))
    .map(([, , body]) => body)
    .join("\n");

describe("KapiRail accent", () => {
  afterEach(() => resetMatchMedia());

  it("draws no accent unless the system asks for one", () => {
    const { container, rerender } = renderKapi(<KapiRail items={items} />);
    expect(railOf(container).hasAttribute("data-accent")).toBe(false);
    rerender(<KapiRail items={items} accent="none" />);
    expect(railOf(container).hasAttribute("data-accent")).toBe(false);
  });

  it.each(["stripe", "tonal"] as const)('`accent="%s"` marks the rail for its rule', async (accent) => {
    const { container } = renderKapi(<KapiRail items={items} activeId="a" accent={accent} />);
    expect(railOf(container).getAttribute("data-accent")).toBe(accent);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("keeps the accent as the bottom bar of a phone", () => {
    setMediaMatches(() => true);
    const { container } = renderKapi(<KapiRail items={items} accent="stripe" />);
    expect(railOf(container).getAttribute("data-accent")).toBe("stripe");
    // There the stripe runs along the top edge, the one that faces the content.
    const phone = css.slice(css.lastIndexOf("@media (max-width: 768px)"));
    expect(phone).toMatch(/\[data-accent="stripe"\]::before \{\s*inset: 0 0 auto;\s*width: auto;/);
  });

  it("reaches the rail drawn from a navigation tree", () => {
    const { container } = renderKapi(<KapiNavRail tree={[{ id: "a", label: "Uno" }]} accent="tonal" />);
    expect(railOf(container).getAttribute("data-accent")).toBe("tonal");
  });

  it("paints both forms from the system colour, through overridable variables", () => {
    expect(rule('[data-accent="stripe"]::before')).toContain("var(--kapi-rail-accent, var(--kapi-mark))");
    expect(rule('.kapi-rail[data-accent="tonal"]')).toContain(
      "var(--kapi-rail-tonal-bg, var(--kapi-primary-soft))"
    );
  });

  it("gives the active item a background of its own on the tinted rail", () => {
    // The active item is normally `--kapi-primary-soft`, the very colour of the tinted rail.
    for (const part of [
      ".kapi-rail__indicator",
      ".kapi-rail__start .kapi-rail__item--on",
      ".kapi-rail__item--account"
    ])
      expect(rule('[data-accent="tonal"]', part), part).toContain("background: var(--kapi-card)");
  });
});
