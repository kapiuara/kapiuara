import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { KapiSelect } from "../components/inputs/KapiSelect";
import { KapiModal } from "../components/overlays/KapiModal";
import { keyboardInsets, placementViewport } from "./viewportInsetLogic";
import { onViewportChange } from "./rafThrottle";

/*
 * On a phone the on-screen keyboard shrinks `visualViewport` and leaves `innerHeight` alone (iOS also
 * scrolls the visual viewport: `offsetTop > 0`). jsdom has no visualViewport: this one stands in for it.
 */
class FakeVisualViewport extends EventTarget {
  height = window.innerHeight;
  offsetTop = 0;
  scale = 1;
  openKeyboard(height: number, offsetTop = 0) {
    this.height = height;
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event("resize"));
  }
}
const install = () => {
  const visual = new FakeVisualViewport();
  Object.defineProperty(window, "visualViewport", { configurable: true, value: visual });
  return visual;
};
const html = document.documentElement;
const rect = (top: number, height = 20) =>
  ({ top, bottom: top + height, left: 20, right: 220, width: 200, height, x: 20, y: top }) as DOMRect;

afterEach(() => {
  Reflect.deleteProperty(window, "visualViewport");
  vi.restoreAllMocks();
});

describe("keyboardInsets", () => {
  it("is what the visual viewport leaves out above and below", () => {
    expect(keyboardInsets(780, { height: 440, offsetTop: 0, scale: 1 })).toEqual({ top: 0, bottom: 340 });
    expect(keyboardInsets(780, { height: 440, offsetTop: 100, scale: 1 })).toEqual({ top: 100, bottom: 240 });
  });
  it("ignores a pinch zoom, a scrollbar and a browser without visualViewport", () => {
    expect(keyboardInsets(780, { height: 390, offsetTop: 50, scale: 2 })).toBeNull();
    expect(keyboardInsets(780, { height: 765, offsetTop: 0, scale: 1 })).toBeNull();
    expect(keyboardInsets(780, null)).toBeNull();
  });
});

describe("placementViewport with the keyboard open", () => {
  it("ends at the keyboard and starts where the page is visible", () => {
    const visual = install();
    expect(placementViewport()).toEqual({ width: window.innerWidth, height: window.innerHeight });
    visual.openKeyboard(400, 60);
    expect(placementViewport()).toEqual({ width: window.innerWidth, height: 460, top: 60 });
  });
});

describe("onViewportChange", () => {
  it("also runs when the visual viewport resizes or scrolls, and lets go of it at the end", async () => {
    const visual = install();
    const fn = vi.fn();
    const stop = onViewportChange(fn);
    visual.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(1));
    visual.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
    stop();
    visual.dispatchEvent(new Event("resize"));
    await new Promise((r) => setTimeout(r, 40));
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe("KapiSelect with the keyboard open", () => {
  const openAt = async (top: number) => {
    const visual = install();
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(264);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect(top));
    const { user } = renderKapi(
      <KapiSelect aria-label="Sede" searchable options={[{ value: "a", label: "Central" }]} />
    );
    await user.click(screen.getByRole("combobox"));
    const menu = document.querySelector<HTMLElement>(".kapisel__menu")!;
    return { visual, menu };
  };
  const max = (menu: HTMLElement) => parseFloat(menu.style.getPropertyValue("--kapi-float-max"));

  it("moves above the field, inside what is visible, when the keyboard covers its place", async () => {
    const { visual, menu } = await openAt(322);
    expect(parseFloat(menu.style.top)).toBeGreaterThan(322);
    act(() => visual.openKeyboard(440));
    await waitFor(() => expect(parseFloat(menu.style.top)).toBeLessThan(322));
    expect(parseFloat(menu.style.top)).toBeGreaterThanOrEqual(0);
    expect(max(menu)).toBeLessThanOrEqual(322);
  });

  it("limits its height to the room that is left, also with offsetTop > 0", async () => {
    const { visual, menu } = await openAt(300);
    act(() => visual.openKeyboard(400, 200));
    // Visible: 200 to 600. Below the field: 600 - 320.
    await waitFor(() => expect(max(menu)).toBeLessThanOrEqual(280));
    expect(max(menu)).toBeGreaterThan(200);
    expect(parseFloat(menu.style.top)).toBeGreaterThanOrEqual(200);
  });
});

describe("dialogs with the keyboard open", () => {
  it("publish how much it covers while they are mounted, and clean up", async () => {
    const visual = install();
    const { unmount } = renderKapi(
      <KapiModal open title="Editar" onClose={() => {}}>
        <input aria-label="Nombre" />
      </KapiModal>
    );
    expect(html.style.getPropertyValue("--kapi-keyboard-bottom")).toBe("");
    act(() => visual.openKeyboard(440, 30));
    await waitFor(() =>
      expect(html.style.getPropertyValue("--kapi-keyboard-bottom")).toBe(`${window.innerHeight - 470}px`)
    );
    expect(html.style.getPropertyValue("--kapi-keyboard-top")).toBe("30px");
    act(() => visual.openKeyboard(window.innerHeight));
    await waitFor(() => expect(html.style.getPropertyValue("--kapi-keyboard-bottom")).toBe(""));
    act(() => visual.openKeyboard(440));
    await waitFor(() => expect(html.style.getPropertyValue("--kapi-keyboard-bottom")).not.toBe(""));
    unmount();
    expect(html.style.getPropertyValue("--kapi-keyboard-bottom")).toBe("");
  });
});
