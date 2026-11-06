import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSlidingIndicator } from "./useSlidingIndicator";

const Probe = () => {
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: "a",
    findActive: (c) => c.querySelector<HTMLElement>("[data-active]")
  });
  return (
    <div ref={containerRef}>
      <button type="button" data-active>
        A
      </button>
      <span ref={indicatorRef} data-testid="indicator" />
    </div>
  );
};

const rect = (width: number) =>
  ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 20,
    width,
    height: 20,
    toJSON: () => ({})
  }) as DOMRect;

describe("useSlidingIndicator", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "fonts");
  });

  const stubFonts = () => {
    let resolveReady!: () => void;
    const ready = new Promise<void>((r) => (resolveReady = r));
    const fonts = Object.assign(new EventTarget(), { ready });
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    return { fonts, resolveReady };
  };

  it("re-measures when fonts become ready and on every font load (item widths change without a resize)", async () => {
    const { fonts, resolveReady } = stubFonts();
    let width = 40;
    vi.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(width));
    vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(300));

    const { getByTestId } = render(<Probe />);
    const indicator = getByTestId("indicator");
    expect(indicator.style.width).toBe("40px");

    width = 46;
    resolveReady();
    await fonts.ready;
    await Promise.resolve();
    expect(indicator.style.width).toBe("46px");

    width = 52;
    fonts.dispatchEvent(new Event("loadingdone"));
    expect(indicator.style.width).toBe("52px");
  });

  it("stops listening on unmount (no measuring after ready or loadingdone)", async () => {
    const { fonts, resolveReady } = stubFonts();
    const spy = vi
      .spyOn(HTMLButtonElement.prototype, "getBoundingClientRect")
      .mockImplementation(() => rect(40));
    const { unmount } = render(<Probe />);
    unmount();
    const calls = spy.mock.calls.length;
    resolveReady();
    await fonts.ready;
    await Promise.resolve();
    fonts.dispatchEvent(new Event("loadingdone"));
    expect(spy.mock.calls.length).toBe(calls);
  });

  /** Un frame: el re-medido por resize va por `onViewportChange` (uno por frame). */
  const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  it("re-positions after a window resize (the item moved or changed width)", async () => {
    let width = 40;
    vi.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(width));
    vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(300));
    const { getByTestId } = render(<Probe />);
    const indicator = getByTestId("indicator");
    expect(indicator.style.width).toBe("40px");

    width = 64;
    window.dispatchEvent(new Event("resize"));
    await nextFrame();
    expect(indicator.style.width).toBe("64px");
  });

  it("coalesces a burst of resize events into one measure per frame, and ignores scroll", async () => {
    const spy = vi
      .spyOn(HTMLButtonElement.prototype, "getBoundingClientRect")
      .mockImplementation(() => rect(40));
    vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(300));
    render(<Probe />);
    await nextFrame();
    const before = spy.mock.calls.length;
    for (let i = 0; i < 5; i++) window.dispatchEvent(new Event("resize"));
    await nextFrame();
    expect(spy.mock.calls.length - before).toBe(1);
    // El indicador vive en coordenadas del contenedor: un scroll de la página no lo mueve.
    document.dispatchEvent(new Event("scroll"));
    await nextFrame();
    expect(spy.mock.calls.length - before).toBe(1);
  });

  it("stops listening to resize on unmount", async () => {
    const spy = vi
      .spyOn(HTMLButtonElement.prototype, "getBoundingClientRect")
      .mockImplementation(() => rect(40));
    const { unmount } = render(<Probe />);
    unmount();
    const calls = spy.mock.calls.length;
    window.dispatchEvent(new Event("resize"));
    await nextFrame();
    expect(spy.mock.calls.length).toBe(calls);
  });

  it("works where document.fonts does not exist", () => {
    const { getByTestId } = render(<Probe />);
    expect(getByTestId("indicator")).toHaveClass("is-visible");
  });
});
