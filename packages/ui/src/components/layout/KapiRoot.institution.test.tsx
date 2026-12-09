/*
 * `institution` and `accent` on a root: the common look of an institution's systems plus the colour
 * that tells one system from another. jsdom applies no CSS, so what is checked is the inline token
 * the root writes, which is what every component reads.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { KAPI_ACCENTS, resolveAccent } from "../../hooks/accentLogic";
import { tintedNeutrals } from "../../hooks/neutralTintLogic";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { EXAMPLE_UNIVERSITY } from "../../test/institutions";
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
    // Adjusted against the page and card the accent itself tinted.
    const onTint = (scheme: "light" | "dark") => {
      const t = tintedNeutrals(KAPI_ACCENTS.teal, scheme);
      return resolveAccent("teal", scheme, { bg: t?.bg ?? "", card: t?.card ?? "" });
    };
    expect(token(rootOf("x"), "--kapi-primary")).toBe(onTint("light"));
    expect(token(rootOf("x"), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.teal, "light")?.bg);
    rerender(
      <KapiRoot theme="dark" accent="teal">
        <p>x</p>
      </KapiRoot>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(onTint("dark"));
    expect(token(rootOf("x"), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.teal, "dark")?.bg);
  });

  it("a page variable pinned by the app wins over the tint", () => {
    render(
      <KapiRoot theme="light" accent="teal" brandTheme={{ tokens: { "--kapi-bg": "#fafafa" } }}>
        <p>x</p>
      </KapiRoot>
    );
    expect(token(rootOf("x"), "--kapi-bg")).toBe("#fafafa");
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
    const uni = EXAMPLE_UNIVERSITY.brand.light;
    render(
      <KapiRoot theme="light" institution={EXAMPLE_UNIVERSITY}>
        <p>x</p>
      </KapiRoot>
    );
    const root = rootOf("x");
    expect(token(root, "--kapi-bg")).toBe(uni.bg);
    expect(token(root, "--kapi-font")).toBe(uni.font);
    expect(token(root, "--kapi-font-heading")).toBe(uni.fontHeading);
  });

  it("two systems of one institution share the neutrals and differ only in the accent", () => {
    render(
      <>
        <KapiRoot theme="light" institution={EXAMPLE_UNIVERSITY} accent="green">
          <p>a</p>
        </KapiRoot>
        <KapiRoot theme="light" institution={EXAMPLE_UNIVERSITY} accent="pink">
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
      <KapiShell theme="light" institution={EXAMPLE_UNIVERSITY} accent="orange">
        <p>x</p>
      </KapiShell>
    );
    expect(token(rootOf("x"), "--kapi-primary")).toBe(
      resolveAccent("orange", "light", EXAMPLE_UNIVERSITY.brand.light)
    );
  });

  describe("the person's colour also tints the page", () => {
    const Pick = ({ color }: { color: string | null }) => {
      const { setAccent } = useKapiTheme();
      return (
        <button type="button" onClick={() => setAccent(color)}>
          elegir
        </button>
      );
    };
    const onTint = (seed: string, scheme: "light" | "dark") => {
      const t = tintedNeutrals(seed, scheme);
      return resolveAccent(seed, scheme, { bg: t?.bg ?? "", card: t?.card ?? "" });
    };

    it("re-tints the neutrals with the colour the person picks, adjusted to AA", async () => {
      render(
        <KapiRoot theme="light" accent="indigo">
          <Pick color="orange" />
        </KapiRoot>
      );
      const root = () => rootOf("elegir");
      expect(token(root(), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.indigo, "light")?.bg);
      await userEvent.click(screen.getByText("elegir"));
      expect(token(root(), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.orange, "light")?.bg);
      expect(token(root(), "--kapi-primary")).toBe(onTint(KAPI_ACCENTS.orange, "light"));
    });

    it("takes a colour of its own, not only a preset", async () => {
      render(
        <KapiRoot theme="dark" accent="indigo">
          <Pick color="#2e7d32" />
        </KapiRoot>
      );
      await userEvent.click(screen.getByText("elegir"));
      expect(token(rootOf("elegir"), "--kapi-bg")).toBe(tintedNeutrals("#2e7d32", "dark")?.bg);
    });

    it("goes back to the system's colour when the person clears it", async () => {
      localStorage.setItem("kapi:accent", "orange");
      render(
        <KapiRoot theme="light" accent="indigo">
          <Pick color={null} />
        </KapiRoot>
      );
      expect(token(rootOf("elegir"), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.orange, "light")?.bg);
      await userEvent.click(screen.getByText("elegir"));
      expect(token(rootOf("elegir"), "--kapi-bg")).toBe(tintedNeutrals(KAPI_ACCENTS.indigo, "light")?.bg);
    });

    it("leaves a page the system pinned by hand", async () => {
      render(
        <KapiRoot theme="light" institution={EXAMPLE_UNIVERSITY} accent="indigo">
          <Pick color="orange" />
        </KapiRoot>
      );
      await userEvent.click(screen.getByText("elegir"));
      expect(token(rootOf("elegir"), "--kapi-bg")).toBe(EXAMPLE_UNIVERSITY.brand.light.bg);
      expect(token(rootOf("elegir"), "--kapi-primary")).toBe(
        resolveAccent("orange", "light", EXAMPLE_UNIVERSITY.brand.light)
      );
    });
  });
});
