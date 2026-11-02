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

describe("useDragScroll: zoneMenu (click derecho simple en una zona)", () => {
  const Zone = ({
    onZone,
    onMenu
  }: {
    onZone: (zone: Element, x: number, y: number) => void;
    onMenu: () => void;
  }) => {
    const ref = useDragScroll<HTMLDivElement>({ onMenu, zoneMenu: { selector: "th", onMenu: onZone } });
    return (
      <div
        data-testid="area"
        ref={(el) => {
          ref.current = el;
          if (el) prepare(el, "auto", "auto");
        }}
      >
        <table>
          <thead>
            <tr>
              <th data-testid="zone">Nombre</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-testid="cell">Ana</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  };
  const setup = () => {
    const calls: Array<[string | null, number, number]> = [];
    let menus = 0;
    const view = render(
      <Zone onZone={(zone, x, y) => calls.push([zone.textContent, x, y])} onMenu={() => (menus += 1)} />
    );
    return { view, calls, menus: () => menus };
  };

  it("menú contextual sin botón apretado (Windows, tecla de menú): abre la zona al instante", () => {
    const { view, calls, menus } = setup();
    const ev = fireEvent.contextMenu(view.getByTestId("zone"), { clientX: 30, clientY: 12 });
    expect(ev).toBe(false); // menú nativo suprimido
    expect(calls).toEqual([["Nombre", 30, 12]]);
    expect(menus()).toBe(0);
  });

  it("menú contextual con el botón apretado (Linux): abre al soltar si no hubo arrastre", () => {
    const { view, calls } = setup();
    const zone = view.getByTestId("zone");
    fireEvent.mouseDown(zone, { button: 2, clientX: 30, clientY: 12 });
    fireEvent.contextMenu(zone, { clientX: 30, clientY: 12 });
    expect(calls).toEqual([]);
    fireEvent.mouseUp(window);
    expect(calls).toEqual([["Nombre", 30, 12]]);
  });

  it("si el click derecho termina en arrastre, no abre el menú de la zona", () => {
    const { view, calls } = setup();
    const zone = view.getByTestId("zone");
    fireEvent.mouseDown(zone, { button: 2, clientX: 30, clientY: 12 });
    fireEvent.contextMenu(zone, { clientX: 30, clientY: 12 });
    fireEvent.mouseMove(window, { clientX: 90, clientY: 70 });
    fireEvent.mouseUp(window);
    expect(calls).toEqual([]);
  });

  it("fuera de la zona sigue el doble click derecho de siempre", () => {
    const { view, calls, menus } = setup();
    const cell = view.getByTestId("cell");
    fireEvent.contextMenu(cell);
    fireEvent.contextMenu(cell);
    expect(menus()).toBe(1);
    expect(calls).toEqual([]);
  });
});
