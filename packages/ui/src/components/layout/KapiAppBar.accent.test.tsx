/*
 * The accent of the system on its top bar: the same bar in every system of the family, with the
 * system's colour as a stripe or a tonal background so it is recognised at a glance.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppBar } from "./KapiAppBar";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAppBar.css"), "utf8");
const barOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi-appbar") as HTMLElement;

describe("KapiAppBar accent", () => {
  it("draws no accent unless the system asks for one", () => {
    const { container } = renderKapi(<KapiAppBar title="Sistema" />);
    expect(barOf(container).hasAttribute("data-accent")).toBe(false);
  });

  it.each(["stripe", "tonal"] as const)('`accent="%s"` marks the bar for its rule', async (accent) => {
    const { container } = renderKapi(<KapiAppBar title="Sistema" accent={accent} />);
    expect(barOf(container).getAttribute("data-accent")).toBe(accent);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('`accent="none"` is the same as leaving it out', () => {
    const { container } = renderKapi(<KapiAppBar title="Sistema" accent="none" />);
    expect(barOf(container).hasAttribute("data-accent")).toBe(false);
  });

  it("paints both forms from the system colour, through overridable variables", () => {
    expect(css).toMatch(/\[data-accent="stripe"\][^}]*var\(--kapi-appbar-accent, var\(--kapi-primary\)\)/);
    expect(css).toMatch(
      /\[data-accent="tonal"\][^}]*var\(--kapi-appbar-tonal-bg, var\(--kapi-primary-soft\)\)/
    );
  });
});

describe("KapiAppBar maxWidth", () => {
  it("takes a name of the shared width scale, like the frame's contentWidth", () => {
    const { container } = renderKapi(<KapiAppBar title="Sistema" maxWidth="lg" />);
    expect(barOf(container).style.getPropertyValue("--kapi-appbar-max")).toBe("var(--kapi-width-lg)");
  });

  it("still takes a number or a CSS length", () => {
    const { container, rerender } = renderKapi(<KapiAppBar title="Sistema" maxWidth={1100} />);
    expect(barOf(container).style.getPropertyValue("--kapi-appbar-max")).toBe("1100px");
    rerender(<KapiAppBar title="Sistema" maxWidth="70rem" />);
    expect(barOf(container).style.getPropertyValue("--kapi-appbar-max")).toBe("70rem");
  });
});
