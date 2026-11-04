import { afterEach, describe, expect, it, vi } from "vitest";
import { resetMatchMedia, setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiRail } from "./KapiRail";

const items = [
  { id: "a", label: "Uno", icon: null },
  { id: "b", label: "Dos", icon: null }
];
const inset = () => document.documentElement.style.getPropertyValue("--kapi-viewport-inset-bottom");

describe("KapiRail · borde inferior publicado", () => {
  afterEach(() => {
    resetMatchMedia();
    vi.restoreAllMocks();
  });

  it("como barra inferior publica su alto en <html> y lo borra al desmontarse", () => {
    setMediaMatches({ "(max-width: 768px)": true });
    const h = window.innerHeight;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.tagName === "NAV"
        ? ({ top: h - 70, bottom: h, left: 0, width: window.innerWidth } as DOMRect)
        : ({ top: 0, bottom: 0, left: 0, width: 0, height: 0, right: 0 } as DOMRect);
    });
    const ref = { current: null as HTMLElement | null };
    const { unmount } = renderKapi(<KapiRail items={items} ref={ref} />);
    expect(inset()).toBe("70px");
    expect(ref.current?.tagName).toBe("NAV");
    unmount();
    expect(inset()).toBe("");
  });

  it("en escritorio (rail vertical) no publica nada", () => {
    renderKapi(<KapiRail items={items} />);
    expect(inset()).toBe("");
  });
});
