import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiWizard } from "../navigation/KapiWizard";
import { KapiSplit } from "./KapiSplit";
import { KapiToolbar } from "./KapiToolbar";

const EDGE = "--kapi-sticky-edge";
const END = "--kapi-sticky-edge-end";
const padded = { overflowY: "auto", paddingTop: 24, paddingBottom: 16 } as const;

/** The element that carries the measured edge, or `null`. */
const measured = (root: HTMLElement, name = EDGE) =>
  Array.from(root.querySelectorAll<HTMLElement>("*")).find((el) => el.style.getPropertyValue(name) !== "") ??
  null;

describe("useStickyEdge", () => {
  it("the sticky toolbar discounts the padding of its scroller", () => {
    const { container } = render(
      <div style={padded}>
        <KapiToolbar sticky aria-label="Tools" />
      </div>
    );
    expect(measured(container)).toBe(screen.getByRole("toolbar", { name: "Tools" }));
    expect(measured(container)!.style.getPropertyValue(EDGE)).toBe("-24px");
  });

  it("the sticky side of KapiSplit too", () => {
    const { container } = render(
      <div style={padded}>
        <KapiSplit stickySide side={<p>Side</p>}>
          Main
        </KapiSplit>
      </div>
    );
    expect(measured(container)).toContainElement(screen.getByText("Side"));
  });

  it("follows the scroller when a resize moves the scroll to the window and back", async () => {
    const { container } = render(
      <div data-testid="box" style={padded}>
        <KapiToolbar sticky aria-label="Tools" />
      </div>
    );
    const box = screen.getByTestId("box");
    const resize = (overflowY: string) =>
      act(async () => {
        box.style.overflowY = overflowY;
        window.dispatchEvent(new Event("resize"));
        await new Promise((done) => setTimeout(done, 50));
      });
    await resize("visible");
    expect(measured(container)).toBeNull();
    await resize("auto");
    expect(measured(container)!.style.getPropertyValue(EDGE)).toBe("-24px");
  });

  it("the wizard measures its buttons when the steps arrive late", () => {
    const wizard = (steps: Parameters<typeof KapiWizard>[0]["steps"]) => (
      <div style={padded}>
        <KapiWizard sticky steps={steps} onFinish={() => {}} />
      </div>
    );
    const { container, rerender } = render(wizard([]));
    expect(measured(container, END)).toBeNull();
    rerender(wizard([{ id: "a", title: "A", content: "Step" }]));
    expect(measured(container, END)!.style.getPropertyValue(END)).toBe("-16px");
  });
});
