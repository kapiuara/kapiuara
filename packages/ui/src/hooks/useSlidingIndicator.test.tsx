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
  ({ x: 0, y: 0, top: 0, left: 0, right: width, bottom: 20, width, height: 20, toJSON: () => ({}) }) as DOMRect;

describe("useSlidingIndicator", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "fonts");
  });

  it("re-measures when a web font finishes loading (item widths change without a resize)", async () => {
    const fonts = Object.assign(new EventTarget(), { ready: Promise.resolve() });
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    let width = 40;
    vi.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(width));
    vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(() => rect(300));

    const { getByTestId } = render(<Probe />);
    const indicator = getByTestId("indicator");
    await fonts.ready;
    expect(indicator.style.width).toBe("40px");

    width = 52;
    fonts.dispatchEvent(new Event("loadingdone"));
    expect(indicator.style.width).toBe("52px");
  });

  it("works where document.fonts does not exist", () => {
    const { getByTestId } = render(<Probe />);
    expect(getByTestId("indicator")).toHaveClass("is-visible");
  });
});
