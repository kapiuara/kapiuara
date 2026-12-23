import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTextarea } from "./KapiTextarea";

/* jsdom no tiene layout: `scrollHeight` se simula por el largo del texto (20px por línea). */
const mockScrollHeight = () =>
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    const value = (this as HTMLTextAreaElement).value ?? "";
    return value.split("\n").length * 20;
  });

afterEach(() => {
  vi.restoreAllMocks();
});

function Host({ value }: { value: string }) {
  const [tick, setTick] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setTick((t) => t + 1)}>
        Render {tick}
      </button>
      <KapiTextarea aria-label="Notas" autosize value={value} onChange={() => undefined} />
    </>
  );
}

describe("KapiTextarea autosize", () => {
  it("no lee el layout en re-renders que no cambian el valor", async () => {
    const spy = mockScrollHeight();
    const { user } = renderKapi(<Host value="hola" />);
    const before = spy.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    const button = screen.getByRole("button");
    await user.click(button);
    await user.click(button);
    await user.click(button);
    expect(spy.mock.calls.length - before).toBe(0);
  });

  it("controlado: crece y se achica cuando cambia el valor", () => {
    mockScrollHeight();
    const { rerender } = renderKapi(<Host value="a" />);
    const box = screen.getByRole("textbox", { name: "Notas" });
    const first = parseFloat(box.style.height);
    rerender(<Host value={"a\nb\nc\nd\ne\nf"} />);
    const grown = parseFloat(box.style.height);
    expect(grown).toBeGreaterThan(first);
    rerender(<Host value="a" />);
    expect(parseFloat(box.style.height)).toBeLessThan(grown);
  });

  it("no controlado: crece al escribir", async () => {
    mockScrollHeight();
    const { user } = renderKapi(<KapiTextarea aria-label="Notas" autosize defaultValue="a" />);
    const box = screen.getByRole("textbox", { name: "Notas" });
    const first = parseFloat(box.style.height);
    await user.type(box, "{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f");
    expect(parseFloat(box.style.height)).toBeGreaterThan(first);
  });

  it("re-mide cuando cambia el ancho (ResizeObserver)", () => {
    const spy = mockScrollHeight();
    const callbacks: ResizeObserverCallback[] = [];
    const Original = globalThis.ResizeObserver;
    class FakeRO {
      constructor(cb: ResizeObserverCallback) {
        callbacks.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = FakeRO as unknown as typeof ResizeObserver;
    // Frames en cola: `flush` los corre (un rAF síncrono dejaría al throttle con el frame "pendiente").
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => frames.push(cb));
    const flush = () => frames.splice(0).forEach((cb) => cb(0));
    try {
      renderKapi(<KapiTextarea aria-label="Notas" autosize defaultValue="a" />);
      expect(callbacks.length).toBe(1);
      const entry = (width: number) =>
        [{ contentRect: { width } } as ResizeObserverEntry] as ResizeObserverEntry[];
      const run = (width: number) =>
        act(() => {
          callbacks[0]!(entry(width), {} as ResizeObserver);
          flush();
        });
      run(300);
      const afterFirst = spy.mock.calls.length;
      run(300); // mismo ancho (p. ej. el alto que cambió el propio autosize): no mide
      expect(spy.mock.calls.length).toBe(afterFirst);
      run(200);
      expect(spy.mock.calls.length).toBeGreaterThan(afterFirst);
    } finally {
      globalThis.ResizeObserver = Original;
    }
  });

  describe("primera notificación del ResizeObserver", () => {
    const setup = () => {
      const callbacks: ResizeObserverCallback[] = [];
      const Original = globalThis.ResizeObserver;
      class FakeRO {
        constructor(cb: ResizeObserverCallback) {
          callbacks.push(cb);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      globalThis.ResizeObserver = FakeRO as unknown as typeof ResizeObserver;
      const frames: FrameRequestCallback[] = [];
      vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => frames.push(cb));
      const notify = (width: number) =>
        act(() => {
          callbacks[0]!([{ contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver);
          frames.splice(0).forEach((cb) => cb(0));
        });
      return { notify, restore: () => (globalThis.ResizeObserver = Original) };
    };

    it("montado oculto (ancho 0, p. ej. en un KapiModal antes de showModal): re-mide al tomar ancho", () => {
      let hidden = true;
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        if (hidden) return 0; // display:none: sin layout
        return ((this as HTMLTextAreaElement).value ?? "").split("\n").length * 20;
      });
      const { notify, restore } = setup();
      try {
        renderKapi(<KapiTextarea aria-label="Notas" autosize defaultValue={"a\nb\nc\nd\ne\nf"} />);
        const box = screen.getByRole("textbox", { name: "Notas" });
        const clipped = parseFloat(box.style.height);
        hidden = false;
        notify(300);
        expect(parseFloat(box.style.height)).toBeGreaterThan(clipped);
      } finally {
        restore();
      }
    });

    it("con el mismo ancho que al montar, la primera notificación no vuelve a medir", () => {
      const spy = mockScrollHeight();
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
      const { notify, restore } = setup();
      try {
        renderKapi(<KapiTextarea aria-label="Notas" autosize defaultValue="a" />);
        const afterMount = spy.mock.calls.length;
        notify(300);
        expect(spy.mock.calls.length).toBe(afterMount);
      } finally {
        restore();
      }
    });
  });
});

// `:where()`: the chat composer sizes its own box and must win.
// jsdom applies no CSS: the heights were measured in Chrome (42 px with a mouse, 44 px on touch).
describe("KapiTextarea.css", () => {
  it("one row asks for the height of a control, not for the 64 px of a box", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(join(here, "KapiTextarea.css"), "utf8");
    expect(css).toMatch(
      /textarea\.kapi-textarea:where\(\[rows="1"\]\)\s*\{\s*min-height: var\(--kapi-ctl-h\);/
    );
  });
});
