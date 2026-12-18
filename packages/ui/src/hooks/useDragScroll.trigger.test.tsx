import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KapiRoot } from "../components/layout/KapiRoot";
import { useDragScroll } from "./useDragScroll";
import type { KapiDragScrollTrigger } from "./dragScrollLogic";

/* jsdom no tiene layout: las medidas son datos planos (ver rightClickDrag.test.tsx). */
const prepare = (el: HTMLElement, overflow = true) => {
  el.style.overflowX = "auto";
  el.style.overflowY = "auto";
  const values: Record<string, number> = {
    clientWidth: 100,
    clientHeight: 100,
    scrollWidth: overflow ? 400 : 100,
    scrollHeight: overflow ? 400 : 100,
    scrollLeft: 50,
    scrollTop: 50
  };
  for (const [key, value] of Object.entries(values))
    Object.defineProperty(el, key, { configurable: true, writable: true, value });
};

const Area = ({
  trigger,
  overflow = true,
  onRowClick
}: {
  trigger?: KapiDragScrollTrigger;
  overflow?: boolean;
  onRowClick?: () => void;
}) => {
  const ref = useDragScroll<HTMLDivElement>({ trigger });
  return (
    <div
      data-testid="area"
      ref={(el) => {
        ref.current = el;
        if (el) prepare(el, overflow);
      }}
    >
      <p data-testid="text" onClick={onRowClick}>
        texto
      </p>
      <button data-testid="btn">ok</button>
      <div data-testid="draggable" draggable="true">
        arrastrable
      </div>
      <span className="kapi-colresize" data-testid="resize" />
    </div>
  );
};

const press = (target: Element, button: number, at: [number, number] = [50, 50]) =>
  fireEvent.mouseDown(target, { button, clientX: at[0], clientY: at[1] });
const move = (to: [number, number]) => fireEvent.mouseMove(window, { clientX: to[0], clientY: to[1] });
const release = () => fireEvent.mouseUp(window);

describe("useDragScroll: trigger", () => {
  it("sin configurar es el secundario: el primario no arrastra", () => {
    const { getByTestId } = render(<Area />);
    const el = getByTestId("area");
    press(getByTestId("text"), 0);
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(50);
    expect(el.scrollTop).toBe(50);
    press(getByTestId("text"), 2);
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(90);
  });

  it("con primary: arrastra con el izquierdo y no con el derecho", () => {
    const { getByTestId } = render(<Area trigger="primary" />);
    const el = getByTestId("area");
    press(getByTestId("text"), 2);
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(50);
    press(getByTestId("text"), 0);
    move([10, 20]);
    release();
    expect(el.scrollLeft).toBe(90);
    expect(el.scrollTop).toBe(80);
  });

  it("con primary y con both el primario mueve los dos ejes; both también acepta el secundario", () => {
    const { getByTestId } = render(<Area trigger="both" />);
    const el = getByTestId("area");
    press(getByTestId("text"), 2);
    move([40, 30]);
    release();
    expect(el.scrollLeft).toBe(60);
    expect(el.scrollTop).toBe(70);
  });

  it("el primario tiene umbral: hasta 5px no scrollea, no limpia la selección ni traga el click", () => {
    const onRowClick = vi.fn();
    const { getByTestId } = render(<Area trigger="primary" onRowClick={onRowClick} />);
    const el = getByTestId("area");
    press(getByTestId("text"), 0);
    move([47, 46]); // (3, 4) = 5px
    expect(el.scrollLeft).toBe(50);
    expect(el.classList.contains("kapi-grabbing")).toBe(false);
    release();
    fireEvent.click(getByTestId("text"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("al pasar el umbral corta la selección de texto y marca el gesto con kapi-grabbing hasta soltar", () => {
    const { getByTestId } = render(<Area trigger="primary" />);
    const el = getByTestId("area");
    const clear = vi.spyOn(window.getSelection()!, "removeAllRanges");
    press(getByTestId("text"), 0);
    move([30, 50]);
    expect(el.classList.contains("kapi-grabbing")).toBe(true);
    expect(clear).toHaveBeenCalled();
    release();
    expect(el.classList.contains("kapi-grabbing")).toBe(false);
    clear.mockRestore();
  });

  it("se traga el click que cierra el arrastre, una sola vez", () => {
    const onRowClick = vi.fn();
    const { getByTestId } = render(<Area trigger="primary" onRowClick={onRowClick} />);
    press(getByTestId("text"), 0);
    move([20, 50]);
    release();
    fireEvent.click(getByTestId("text"));
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(getByTestId("text"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("si el navegador no emite el click, la guarda se retira sola y no traga uno futuro", () => {
    vi.useFakeTimers();
    try {
      const onRowClick = vi.fn();
      const { getByTestId } = render(<Area trigger="primary" onRowClick={onRowClick} />);
      press(getByTestId("text"), 0);
      move([20, 50]);
      release();
      act(() => {
        vi.runAllTimers();
      });
      fireEvent.click(getByTestId("text"));
      expect(onRowClick).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("un click sin arrastre no se traga", () => {
    const onRowClick = vi.fn();
    const { getByTestId } = render(<Area trigger="primary" onRowClick={onRowClick} />);
    press(getByTestId("text"), 0);
    release();
    fireEvent.click(getByTestId("text"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["un interactivo", "btn"],
    ["un draggable", "draggable"],
    ["el tirador de resize de columna", "resize"]
  ])("no arranca sobre %s", (_name, id) => {
    const { getByTestId } = render(<Area trigger="primary" />);
    const el = getByTestId("area");
    press(getByTestId(id), 0);
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(50);
    expect(el.scrollTop).toBe(50);
  });

  it("no arranca con doble click ni con modificador", () => {
    const { getByTestId } = render(<Area trigger="primary" />);
    const el = getByTestId("area");
    fireEvent.mouseDown(getByTestId("text"), { button: 0, detail: 2, clientX: 50, clientY: 50 });
    move([10, 10]);
    release();
    fireEvent.mouseDown(getByTestId("text"), { button: 0, shiftKey: true, clientX: 50, clientY: 50 });
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(50);
  });

  it("no arranca sobre la barra de scroll (fuera del área de contenido)", () => {
    const { getByTestId } = render(<Area trigger="primary" />);
    const el = getByTestId("area");
    press(el, 0, [100, 50]);
    move([10, 10]);
    release();
    expect(el.scrollLeft).toBe(50);
  });

  it("sin nada que scrollear no arranca ni se traga el click", () => {
    const onRowClick = vi.fn();
    const { getByTestId } = render(<Area trigger="primary" overflow={false} onRowClick={onRowClick} />);
    press(getByTestId("text"), 0);
    move([10, 10]);
    release();
    fireEvent.click(getByTestId("text"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("con sólo el primario el menú nativo del derecho se queda", () => {
    const { getByTestId } = render(<Area trigger="primary" />);
    expect(fireEvent.contextMenu(getByTestId("text"))).toBe(true);
  });
});

describe("useDragScroll: la manito", () => {
  it("sale con desborde real y el primario; no con el secundario ni sin desborde", () => {
    const withOverflow = render(<Area trigger="primary" />);
    expect(withOverflow.getByTestId("area").classList.contains("kapi-dragscroll")).toBe(true);
    withOverflow.unmount();

    const short = render(<Area trigger="primary" overflow={false} />);
    expect(short.getByTestId("area").classList.contains("kapi-dragscroll")).toBe(false);
    short.unmount();

    const secondary = render(<Area />);
    expect(secondary.getByTestId("area").classList.contains("kapi-dragscroll")).toBe(false);
  });

  it("kapi-grabbing mientras arrastra, y kapi-dragscroll se conserva", () => {
    const { getByTestId } = render(<Area trigger="both" />);
    const el = getByTestId("area");
    press(getByTestId("text"), 0);
    move([20, 50]);
    expect(el.classList.contains("kapi-grabbing")).toBe(true);
    release();
    expect(el.classList.contains("kapi-grabbing")).toBe(false);
    expect(el.classList.contains("kapi-dragscroll")).toBe(true);
  });
});

describe("KapiRoot dragScrollTrigger: default < raíz < prop del área", () => {
  const drag = (el: HTMLElement, button: number) => {
    press(el.firstElementChild!, button);
    move([10, 50]);
    release();
  };

  it("la raíz fija el disparador de toda el área", () => {
    const { getByTestId } = render(
      <KapiRoot dragScrollTrigger="primary">
        <Area />
      </KapiRoot>
    );
    const el = getByTestId("area");
    drag(el, 0);
    expect(el.scrollLeft).toBe(90);
  });

  it("la prop del área le gana a la raíz", () => {
    const { getByTestId } = render(
      <KapiRoot dragScrollTrigger="primary">
        <Area trigger="secondary" />
      </KapiRoot>
    );
    const el = getByTestId("area");
    drag(el, 0);
    expect(el.scrollLeft).toBe(50);
    drag(el, 2);
    expect(el.scrollLeft).toBe(90);
  });

  it("una raíz anidada sin valor hereda la de arriba", () => {
    const { getByTestId } = render(
      <KapiRoot dragScrollTrigger="primary">
        <KapiRoot>
          <Area />
        </KapiRoot>
      </KapiRoot>
    );
    const el = getByTestId("area");
    drag(el, 0);
    expect(el.scrollLeft).toBe(90);
  });

  it("sin raíz que lo fije el default no cambia", () => {
    const { getByTestId } = render(
      <KapiRoot>
        <Area />
      </KapiRoot>
    );
    const el = getByTestId("area");
    drag(el, 0);
    expect(el.scrollLeft).toBe(50);
  });
});

describe("useDragScroll: áreas de adhesión (optIn) y áreas anidadas", () => {
  const OptIn = ({ trigger }: { trigger?: KapiDragScrollTrigger }) => {
    const ref = useDragScroll<HTMLDivElement>({ optIn: true, trigger });
    return (
      <div
        data-testid="area"
        ref={(el) => {
          ref.current = el;
          if (el) prepare(el);
        }}
      >
        <p data-testid="text">texto</p>
      </div>
    );
  };

  it("sin disparador no hace nada: ni arrastra con ningún botón, ni toca el menú nativo, ni la manito", () => {
    const { getByTestId } = render(<OptIn />);
    const el = getByTestId("area");
    for (const button of [0, 2]) {
      press(getByTestId("text"), button);
      move([10, 10]);
      release();
    }
    expect(el.scrollLeft).toBe(50);
    expect(fireEvent.contextMenu(getByTestId("text"))).toBe(true);
    expect(el.classList.contains("kapi-dragscroll")).toBe(false);
  });

  it("con el disparador de la raíz funciona", () => {
    const { getByTestId } = render(
      <KapiRoot dragScrollTrigger="primary">
        <OptIn />
      </KapiRoot>
    );
    const el = getByTestId("area");
    press(getByTestId("text"), 0);
    move([10, 50]);
    release();
    expect(el.scrollLeft).toBe(90);
    expect(el.classList.contains("kapi-dragscroll")).toBe(true);
  });

  it("con áreas anidadas el gesto es de la de adentro: la de afuera no se mueve ni traga otro click", () => {
    const onClick = vi.fn();
    const Nested = () => {
      const outer = useDragScroll<HTMLDivElement>({ trigger: "primary" });
      const inner = useDragScroll<HTMLDivElement>({ trigger: "primary" });
      return (
        <div
          data-testid="outer"
          ref={(el) => {
            outer.current = el;
            if (el) prepare(el);
          }}
        >
          <div
            data-testid="inner"
            ref={(el) => {
              inner.current = el;
              if (el) prepare(el);
            }}
          >
            <p data-testid="text" onClick={onClick}>
              texto
            </p>
          </div>
        </div>
      );
    };
    const { getByTestId } = render(<Nested />);
    press(getByTestId("text"), 0);
    move([10, 50]);
    expect(getByTestId("outer").classList.contains("kapi-grabbing")).toBe(false);
    release();
    expect(getByTestId("inner").scrollLeft).toBe(90);
    expect(getByTestId("outer").scrollLeft).toBe(50);
  });
});
