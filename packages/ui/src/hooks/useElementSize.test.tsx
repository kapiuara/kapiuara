import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useElementSize } from "./useElementSize";
import { sameSize } from "./elementSizeLogic";

/**
 * El stub de `ResizeObserver` de `src/test/polyfills.ts` nunca notifica (jsdom no hace layout), así
 * que acá se instala uno controlable: observar registra el callback y el test decide cuándo dispara.
 * Sin esto el hook se probaría sólo en su rama inicial, que es la que menos importa.
 */
type Disparar = (rect: { width: number; height: number }) => void;
let disparar: Disparar | null = null;
let observados = 0;
let desconectados = 0;

beforeEach(() => {
  observados = 0;
  desconectados = 0;
  disparar = null;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly cb: ResizeObserverCallback) {}
      observe(el: Element) {
        observados += 1;
        disparar = ({ width, height }) => {
          el.getBoundingClientRect = () =>
            ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0 }) as DOMRect;
          this.cb([] as unknown as ResizeObserverEntry[], this as unknown as ResizeObserver);
        };
      }
      unobserve() {}
      disconnect() {
        desconectados += 1;
      }
    }
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("sameSize", () => {
  it("compara por valor, que es lo que evita un render por cada frame de resize", () => {
    expect(sameSize({ width: 10, height: 20 }, { width: 10, height: 20 })).toBe(true);
    expect(sameSize({ width: 10, height: 20 }, { width: 11, height: 20 })).toBe(false);
    expect(sameSize({ width: 10, height: 20 }, { width: 10, height: 21 })).toBe(false);
  });
});

describe("useElementSize", () => {
  it("arranca en cero hasta que mide", () => {
    const { result } = renderHook(() => useElementSize());
    expect(result.current.width).toBe(0);
    expect(result.current.height).toBe(0);
  });

  it("publica el tamaño cuando el elemento cambia", () => {
    const Demo = () => {
      const { ref, width, height } = useElementSize();
      return (
        <div ref={ref} data-testid="caja">
          {width}×{height}
        </div>
      );
    };
    const { getByTestId } = render(<Demo />);
    expect(observados).toBe(1);

    act(() => disparar?.({ width: 320, height: 180 }));
    expect(getByTestId("caja").textContent).toBe("320×180");
  });

  it("un resize al MISMO tamaño no vuelve a renderizar", () => {
    let renders = 0;
    const Demo = () => {
      renders += 1;
      const { ref } = useElementSize();
      return <div ref={ref} />;
    };
    render(<Demo />);
    act(() => disparar?.({ width: 100, height: 50 }));
    const despuesDelPrimero = renders;

    act(() => disparar?.({ width: 100, height: 50 }));
    act(() => disparar?.({ width: 100, height: 50 }));
    expect(renders).toBe(despuesDelPrimero);
  });

  it("desconecta el observador al desmontar", () => {
    const Demo = () => {
      const { ref } = useElementSize();
      return <div ref={ref} />;
    };
    const { unmount } = render(<Demo />);
    unmount();
    expect(desconectados).toBe(1);
  });
});
