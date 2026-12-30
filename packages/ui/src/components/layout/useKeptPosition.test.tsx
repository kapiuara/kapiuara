import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiCardList } from "./KapiCardList";

const CARD = 100;
const ids = Array.from({ length: 10 }, (_, i) => `c${i}`);
const rect = (top: number, height: number) => new DOMRect(0, top, 300, height);

const App = ({ screen, shown = screen }: { screen: string; shown?: string }) => (
  <KapiAppFrame scrollKey={screen}>
    {shown === "/list" ? (
      <KapiCardList items={ids} getId={(id) => id} renderItem={(id) => id} positionKey="kept-test" />
    ) : (
      "record"
    )}
  </KapiAppFrame>
);

/** jsdom has no layout: every card is 100px tall and moves with the scroll of the frame. */
const contentOf = (root: HTMLElement) => root.querySelector<HTMLElement>(".kapi-frame__content")!;
const scrollTo = async (content: HTMLElement, top: number) => {
  content.scrollTop = top;
  await act(async () => {
    content.dispatchEvent(new Event("scroll"));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
};

describe("KapiCardList positionKey inside a KapiAppFrame with scrollKey", () => {
  beforeEach(() => {
    const style = document.createElement("style");
    style.id = "kept";
    style.textContent = ".kapi-frame__content { overflow-y: auto }";
    document.head.append(style);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const id = (this as HTMLElement).dataset.kapiCard;
      const scroller = this.closest<HTMLElement>(".kapi-frame__content");
      return id && scroller ? rect(ids.indexOf(id) * CARD - scroller.scrollTop, CARD) : rect(0, 0);
    });
    HTMLElement.prototype.scrollBy = function (this: HTMLElement, _x?: unknown, y?: number) {
      this.scrollTop += y ?? 0;
    } as typeof HTMLElement.prototype.scrollBy;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.getElementById("kept")?.remove();
    Reflect.deleteProperty(HTMLElement.prototype, "scrollBy");
  });

  it("comes back where it was, also if the frame went up before the list left", async () => {
    const { container, rerender } = render(<App screen="/list" />);
    const content = contentOf(container);
    await scrollTo(content, 430);
    // The route of the record is still loading: the address changed and the list is on screen.
    rerender(<App screen="/record" shown="/list" />);
    expect(content.scrollTop).toBe(0);
    await scrollTo(content, 0);
    rerender(<App screen="/record" />);
    rerender(<App screen="/list" />);
    await scrollTo(content, content.scrollTop);
    expect(content.scrollTop).toBe(430);
  });

  it("going up by hand is remembered: it comes back to the top", async () => {
    const { container, rerender } = render(<App screen="/list" />);
    const content = contentOf(container);
    await scrollTo(content, 430);
    await scrollTo(content, 0);
    rerender(<App screen="/record" />);
    rerender(<App screen="/list" />);
    await scrollTo(content, content.scrollTop);
    expect(content.scrollTop).toBe(0);
  });
});
