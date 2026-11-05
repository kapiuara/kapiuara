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
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    try {
      renderKapi(<KapiTextarea aria-label="Notas" autosize defaultValue="a" />);
      expect(callbacks.length).toBe(1);
      const entry = (width: number) =>
        [{ contentRect: { width } } as ResizeObserverEntry] as ResizeObserverEntry[];
      const run = (width: number) => act(() => callbacks[0]!(entry(width), {} as ResizeObserver));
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
});
