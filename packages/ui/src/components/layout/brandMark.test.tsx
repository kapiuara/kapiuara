/*
 * The brand mark (`accent={{ action, mark }}`): the frame's stripe and the active indicators read
 * `--kapi-mark` / `--kapi-indicator`, which default to the action colour, so nothing changes for a
 * root that does not set a mark.
 */
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KapiRoot } from "./KapiRoot";

const here = dirname(fileURLToPath(import.meta.url));
const sheet = (path: string): string => readFileSync(join(here, "..", path), "utf8");
const rootOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi") as HTMLElement;

describe("brand mark", () => {
  it("a root with a mark writes it, and the indicator falls back to the action colour where it is under 3:1", () => {
    const { container } = render(
      <KapiRoot theme="light" accent={{ action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" }} />
    );
    const style = rootOf(container).style;
    expect(style.getPropertyValue("--kapi-primary")).toBe("#0b2545");
    expect(style.getPropertyValue("--kapi-mark")).toBe("#f2b705");
    expect(style.getPropertyValue("--kapi-indicator")).toBe("var(--kapi-primary)");
  });

  it("in dark the same mark passes 3:1 and paints the indicators too", () => {
    const { container } = render(
      <KapiRoot theme="dark" accent={{ action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" }} />
    );
    expect(rootOf(container).style.getPropertyValue("--kapi-indicator")).toBe("#f2b705");
  });

  it("a plain accent writes no mark: the tokens keep it on the primary", () => {
    const { container } = render(<KapiRoot theme="light" accent="#f2b705" />);
    expect(rootOf(container).style.getPropertyValue("--kapi-mark")).toBe("");
    expect(rootOf(container).style.getPropertyValue("--kapi-indicator")).toBe("");
  });

  it("the indicators read --kapi-indicator, and a nav with its own tone keeps the tone", () => {
    expect(sheet("navigation/KapiNav.css")).toMatch(
      /\.kapi-nav \{[^}]*--kapi-nav-mark: var\(--kapi-indicator\)/
    );
    expect(sheet("navigation/KapiNav.css")).toMatch(
      /\.kapi-nav--family\s*\)\s*\{\s*--kapi-nav-mark: var\(--kapi-tone\)/
    );
    expect(sheet("navigation/KapiNav.css")).toMatch(
      /kapi-nav__indicator \{[^}]*border-bottom: 2px solid var\(--kapi-nav-mark\)/
    );
    expect(sheet("navigation/KapiToc.css")).toMatch(
      /is-on \{[^}]*border-inline-start-color: var\(--kapi-indicator\)/
    );
    expect(sheet("navigation/navigation.css")).toMatch(
      /kapi-tree__row::after \{[^}]*background: var\(--kapi-indicator\)/
    );
    expect(sheet("layout/KapiAppLauncher.css")).toMatch(
      /is-current \{[^}]*inset 0 0 0 2px var\(--kapi-indicator\)/
    );
  });
});
