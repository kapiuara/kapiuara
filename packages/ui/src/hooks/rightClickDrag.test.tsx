import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDragScroll } from "./useDragScroll";
import { useGlobalRightClick } from "./useGlobalRightClick";

/*
 * jsdom no tiene layout ni scroll real: se fijan las medidas y `scrollLeft`/`scrollTop` pasan a ser datos
 * planos. Lo que se prueba es qué ejes ESCRIBE el arrastre, no cómo se ve el scroll.
 */
const prepare = (el: HTMLElement, overflowX: string, overflowY: string) => {
  el.style.overflowX = overflowX;
  el.style.overflowY = overflowY;
  const values: Record<string, number> = {
    clientWidth: 100,
    clientHeight: 100,
    scrollWidth: 400,
    scrollHeight: 400,
    scrollLeft: 50,
    scrollTop: 50
  };
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(el, key, { configurable: true, writable: true, value });
  }
};

const drag = (down: Element, from: [number, number], to: [number, number]) => {
  fireEvent.mouseDown(down, { button: 2, clientX: from[0], clientY: from[1] });
  fireEvent.mouseMove(window, { clientX: to[0], clientY: to[1] });
  fireEvent.mouseUp(window);
};

const DragScroll = ({ x, y }: { x: string; y: string }) => {
  const ref = useDragScroll<HTMLDivElement>();
  return (
    <div
      data-testid="area"
      ref={(el) => {
        ref.current = el;
        if (el) prepare(el, x, y);
      }}
    />
  );
};

const Global = () => {
  useGlobalRightClick();
  return <div data-testid="area" />;
};

describe("useDragScroll: sólo mueve los ejes que scrollean", () => {
  it("overflow-x hidden con desborde horizontal: mueve Y y deja X quieto", () => {
    const { getByTestId } = render(<DragScroll x="hidden" y="auto" />);
    const el = getByTestId("area");
    drag(el, [100, 100], [60, 70]);
    expect(el.scrollTop).toBe(80);
    expect(el.scrollLeft).toBe(50);
  });

  it("overflow-y hidden: mueve X y deja Y quieto", () => {
    const { getByTestId } = render(<DragScroll x="auto" y="hidden" />);
    const el = getByTestId("area");
    drag(el, [100, 100], [60, 70]);
    expect(el.scrollLeft).toBe(90);
    expect(el.scrollTop).toBe(50);
  });

  it("los dos ejes (caso KapiTable): mueve los dos", () => {
    const { getByTestId } = render(<DragScroll x="auto" y="auto" />);
    const el = getByTestId("area");
    drag(el, [100, 100], [60, 70]);
    expect(el.scrollLeft).toBe(90);
    expect(el.scrollTop).toBe(80);
  });
});

describe("useGlobalRightClick: sólo mueve los ejes que scrollean", () => {
  it("overflow-x hidden con desborde horizontal: mueve Y y deja X quieto", () => {
    const { getByTestId } = render(<Global />);
    const el = getByTestId("area");
    prepare(el, "hidden", "auto");
    drag(el, [100, 100], [60, 70]);
    expect(el.scrollTop).toBe(80);
    expect(el.scrollLeft).toBe(50);
  });

  it("los dos ejes: mueve los dos", () => {
    const { getByTestId } = render(<Global />);
    const el = getByTestId("area");
    prepare(el, "auto", "auto");
    drag(el, [100, 100], [60, 70]);
    expect(el.scrollLeft).toBe(90);
    expect(el.scrollTop).toBe(80);
  });
});
