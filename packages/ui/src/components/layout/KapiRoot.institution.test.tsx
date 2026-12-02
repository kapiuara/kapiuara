/*
 * `institution` and `accent` on a root: the common look of an institution's systems plus the colour
 * that tells one system from another. jsdom applies no CSS, so what is checked is the inline token
 * the root writes, which is what every component reads.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resolveAccent } from "../../hooks/accentLogic";
import { KAPI_INSTITUTIONS } from "../../hooks/institutionLogic";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { KapiRoot } from "./KapiRoot";
import { KapiShell } from "./KapiShell";

afterEach(() => localStorage.clear());

const rootOf = (text: string): HTMLElement => screen.getByText(text).closest(".kapi") as HTMLElement;
const token = (el: HTMLElement, name: string): string => el.style.getPropertyValue(name);

describe("KapiRoot institution / accent", () => {
  it("`accent` writes the system colour, adjusted to read in the scheme that shows", () => {
    const { rerender } = render(
      <KapiRoot theme="light" accent="teal">
        <p>x</p>
      </KapiRoot>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(resolveAccent("teal", "light"));
    rerender(
      <KapiRoot theme="dark" accent="teal">
        <p>x</p>
      </KapiRoot>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(resolveAccent("teal", "dark"));
  });

  it("`accent` takes any colour too, not only a preset", () => {
    render(
      <KapiRoot theme="light" accent="#ffd54f">
        <p>x</p>
      </KapiRoot>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(resolveAccent("#ffd54f", "light"));
  });

  it("`institution` applies the shared neutrals and type with one prop", () => {
    const ucu = KAPI_INSTITUTIONS.ucu.brand.light;
    render(
      <KapiRoot theme="light" institution="ucu">
        <p>x</p>
      </KapiRoot>
    );
    const root = rootOf("x");
    expect(token(root, "--kapi-bg")).toBe(ucu.bg);
    expect(token(root, "--kapi-font")).toBe(ucu.font);
    expect(token(root, "--kapi-font-heading")).toBe(ucu.fontHeading);
  });

  it("two systems of one institution share the neutrals and differ only in the accent", () => {
    render(
      <>
        <KapiRoot theme="light" institution="ucu" accent="green">
          <p>a</p>
        </KapiRoot>
        <KapiRoot theme="light" institution="ucu" accent="pink">
          <p>b</p>
        </KapiRoot>
      </>
    );
    const [a, b] = [rootOf("a"), rootOf("b")];
    expect(token(a, "--kapi-bg")).toBe(token(b, "--kapi-bg"));
    expect(token(a, "--kapi-primary")).not.toBe(token(b, "--kapi-primary"));
  });

  it("the person's own accent still wins over the system's", async () => {
    const Pick = () => {
      const { setAccent } = useKapiTheme();
      return (
        <button type="button" onClick={() => setAccent("#7a1fa2")}>
          elegir
        </button>
      );
    };
    render(
      <KapiRoot theme="light" accent="teal">
        <Pick />
      </KapiRoot>
    );
    await userEvent.click(screen.getByText("elegir"));
    expect(screen.getByText("elegir").closest(".kapi")?.getAttribute("style")).toContain("#7a1fa2");
  });

  it("works the same on `KapiShell`, the root of a whole app", () => {
    render(
      <KapiShell theme="light" institution="ucu" accent="orange">
        <p>x</p>
      </KapiShell>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(
      resolveAccent("orange", "light", KAPI_INSTITUTIONS.ucu.brand.light)
    );
  });
});
