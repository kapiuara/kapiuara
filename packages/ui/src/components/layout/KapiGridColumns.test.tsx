import { createRef } from "react";
import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCol } from "./KapiCol";
import { KapiGrid } from "./KapiGrid";

/*
 * jsdom no aplica el CSS, así que acá se prueba lo que el componente ESCRIBE (clases, custom
 * properties, atributos) y no el layout resultante. Que las columnas midan lo que dicen lo mide el
 * navegador: ver la corrida con Chromium del reporte de T3 y la regresión visual.
 */

let observers: Array<() => void> = [];
let width = 1000;
const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");

class FakeResizeObserver {
  constructor(private readonly cb: () => void) {}
  observe() {
    observers.push(this.cb);
  }
  unobserve() {}
  disconnect() {
    observers = observers.filter((o) => o !== this.cb);
  }
}

beforeEach(() => {
  observers = [];
  width = 1000;
  globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => width });
});

afterEach(() => {
  if (original) Object.defineProperty(HTMLElement.prototype, "clientWidth", original);
});

describe("KapiGrid columns", () => {
  it("escribe el conteo y el gap como custom properties, sin gridTemplateColumns ni gap inline", () => {
    renderKapi(
      <KapiGrid columns={12} gap={8} data-testid="g">
        <KapiCol>a</KapiCol>
      </KapiGrid>
    );
    const grid = screen.getByTestId("g");
    expect(grid).toHaveClass("kapi-gridx", "kapi-gridx--span");
    expect(grid.style.getPropertyValue("--kapi-grid-tracks")).toBe("12");
    expect(grid.style.getPropertyValue("--kapi-grid-gap")).toBe("8px");
    expect(grid.style.gridTemplateColumns).toBe("");
    expect(grid.style.gap).toBe("");
  });

  it("sin `columns` no cambia: sigue siendo la grilla de siempre", () => {
    renderKapi(<KapiGrid cols={3} data-testid="g" />);
    const grid = screen.getByTestId("g");
    expect(grid).not.toHaveClass("kapi-gridx--span");
    // El valor AUTORADO es `minmax(0, 1fr)` y lo fija `layoutPrimitives.test.ts` sobre la función
    // pura. Acá se lee del CSSOM, que desde jsdom 31 serializa el cero con unidad (`0px`).
    // La diferencia es del serializador, no de la librería.
    expect(grid.style.gridTemplateColumns).toBe("repeat(3, minmax(0px, 1fr))");
  });

  it("`columns` gana sobre `cols` y `min`", () => {
    renderKapi(<KapiGrid columns={12} cols={3} min={100} data-testid="g" />);
    const grid = screen.getByTestId("g");
    expect(grid).toHaveClass("kapi-gridx--span");
    expect(grid.style.gridTemplateColumns).toBe("");
  });

  it("`columns` inválido cae a la grilla de siempre", () => {
    renderKapi(<KapiGrid columns={0} data-testid="g" />);
    expect(screen.getByTestId("g")).not.toHaveClass("kapi-gridx--span");
  });

  it("el style del usuario se conserva y el passthrough llega al div", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiGrid
        columns={12}
        ref={ref}
        className="mia"
        style={{ color: "red" }}
        data-extra="filas"
        data-testid="g"
      />
    );
    const grid = screen.getByTestId("g");
    expect(ref.current).toBe(grid);
    expect(grid).toHaveClass("mia");
    expect(grid.style.color).toBe("red");
    expect(grid).toHaveAttribute("data-extra", "filas");
  });

  it("sin `breakpoints` no mide ni escribe data-kapi-bp (lo decide el @container)", () => {
    renderKapi(<KapiGrid columns={12} data-testid="g" />);
    expect(screen.getByTestId("g")).not.toHaveAttribute("data-kapi-bp");
    expect(observers).toHaveLength(0);
  });

  it("con `breakpoints` escribe el breakpoint activo según su ancho", () => {
    width = 650;
    renderKapi(<KapiGrid columns={12} breakpoints={{ md: 600 }} data-testid="g" />);
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "md");
  });

  it("con `breakpoints` reacciona cuando cambia el ancho", () => {
    width = 400;
    renderKapi(<KapiGrid columns={12} breakpoints={{ md: 600 }} data-testid="g" />);
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "xs");
    width = 1300;
    act(() => observers.forEach((o) => o()));
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "xl");
  });

  it("un `breakpoints` nuevo en cada render (objeto literal) no vuelve a observar", () => {
    const { rerender } = renderKapi(<KapiGrid columns={12} breakpoints={{ md: 600 }} data-testid="g" />);
    const before = observers.length;
    rerender(<KapiGrid columns={12} breakpoints={{ md: 600 }} data-testid="g" />);
    expect(observers.length).toBe(before);
  });
});

describe("KapiCol", () => {
  it("escribe span/offset/order por breakpoint como custom properties, nunca gridColumn ni order", () => {
    renderKapi(
      <KapiGrid columns={12}>
        <KapiCol
          span={{ xs: 6, md: 4, lg: 3, xl: 2 }}
          offset={{ md: 1 }}
          order={{ xs: "last", md: 2 }}
          data-testid="c"
        >
          a
        </KapiCol>
      </KapiGrid>
    );
    const col = screen.getByTestId("c");
    expect(col).toHaveClass("kapi-col");
    expect(col.style.getPropertyValue("--kapi-col-span-xs")).toBe("6");
    expect(col.style.getPropertyValue("--kapi-col-span-md")).toBe("4");
    expect(col.style.getPropertyValue("--kapi-col-span-lg")).toBe("3");
    expect(col.style.getPropertyValue("--kapi-col-span-xl")).toBe("2");
    expect(col.style.getPropertyValue("--kapi-col-offset-md")).toBe("1");
    expect(col.style.getPropertyValue("--kapi-col-order-xs")).toBe("calc(var(--kapi-grid-tracks) + 1)");
    expect(col.style.getPropertyValue("--kapi-col-order-md")).toBe("2");
    expect(col.style.gridColumn).toBe("");
    expect(col.style.order).toBe("");
    expect(col.style.marginInlineStart).toBe("");
  });

  it("sin props no escribe estilo inline", () => {
    renderKapi(<KapiCol data-testid="c">a</KapiCol>);
    expect(screen.getByTestId("c").getAttribute("style")).toBeNull();
  });

  it("className, style, ref y passthrough; el style del usuario se suma", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiCol ref={ref} span={6} className="mia" style={{ color: "red" }} id="x" data-testid="c">
        a
      </KapiCol>
    );
    const col = screen.getByTestId("c");
    expect(ref.current).toBe(col);
    expect(col).toHaveClass("kapi-col", "mia");
    expect(col.id).toBe("x");
    expect(col.style.color).toBe("red");
    expect(col.style.getPropertyValue("--kapi-col-span-xs")).toBe("6");
  });

  it("un `role` del consumidor no lo pisa el componente", () => {
    renderKapi(<KapiCol role="group" data-testid="c" />);
    expect(screen.getByTestId("c")).toHaveAttribute("role", "group");
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiGrid columns={12} breakpoints={{ md: 600 }}>
        <KapiCol span={{ xs: 12, md: 6 }}>uno</KapiCol>
        <KapiCol span={{ xs: 12, md: 6 }}>dos</KapiCol>
      </KapiGrid>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiGrid viewport", () => {
  const originalInner = Object.getOwnPropertyDescriptor(window, "innerWidth");
  const setViewport = (w: number) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: w });
  };
  const resizeWindow = async (w: number) => {
    setViewport(w);
    await act(async () => {
      window.dispatchEvent(new Event("resize"));
      await new Promise((r) => setTimeout(r, 40));
    });
  };

  afterEach(() => {
    if (originalInner) Object.defineProperty(window, "innerWidth", originalInner);
    vi.restoreAllMocks();
  });

  it("sin `viewport` no marca la grilla: el modo contenedor no cambia", () => {
    renderKapi(<KapiGrid columns={12} data-testid="g" />);
    const grid = screen.getByTestId("g");
    expect(grid).not.toHaveClass("kapi-gridx--viewport");
    expect(grid).not.toHaveAttribute("data-kapi-bp");
    expect(observers).toHaveLength(0);
  });

  it("`viewport` sólo agrega la clase: sin JS, sin observer y sin data-kapi-bp (lo decide @media)", () => {
    const add = vi.spyOn(window, "addEventListener");
    renderKapi(<KapiGrid columns={12} viewport data-testid="g" />);
    const grid = screen.getByTestId("g");
    expect(grid).toHaveClass("kapi-gridx", "kapi-gridx--span", "kapi-gridx--viewport");
    expect(grid).not.toHaveAttribute("data-kapi-bp");
    expect(observers).toHaveLength(0);
    expect(add.mock.calls.filter(([type]) => type === "resize")).toHaveLength(0);
  });

  it("`viewport` sigue escribiendo sólo custom properties", () => {
    renderKapi(<KapiGrid columns={12} viewport gap={8} data-testid="g" />);
    const grid = screen.getByTestId("g");
    expect(grid.style.getPropertyValue("--kapi-grid-tracks")).toBe("12");
    expect(grid.style.gridTemplateColumns).toBe("");
    expect(grid.style.gap).toBe("");
  });

  it("`viewport` con `breakpoints` mide la ventana, no la grilla", () => {
    width = 100;
    setViewport(900);
    renderKapi(<KapiGrid columns={12} viewport breakpoints={{ md: 600 }} data-testid="g" />);
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "md");
    expect(observers).toHaveLength(0);
  });

  it("`viewport` con `breakpoints` reacciona al resize de la ventana", async () => {
    setViewport(400);
    renderKapi(<KapiGrid columns={12} viewport breakpoints={{ md: 600 }} data-testid="g" />);
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "xs");
    await resizeWindow(1300);
    expect(screen.getByTestId("g")).toHaveAttribute("data-kapi-bp", "xl");
  });

  it("varias grillas con `viewport` + `breakpoints` comparten UN listener de resize y lo sueltan al desmontar", () => {
    setViewport(900);
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderKapi(
      <>
        <KapiGrid columns={12} viewport breakpoints={{ md: 600 }} />
        <KapiGrid columns={12} viewport breakpoints={{ lg: 700 }} />
        <KapiGrid columns={12} viewport breakpoints={{ xl: 800 }} />
      </>
    );
    expect(add.mock.calls.filter(([type]) => type === "resize")).toHaveLength(1);
    unmount();
    expect(remove.mock.calls.filter(([type]) => type === "resize")).toHaveLength(1);
  });

  it("`viewport` sin `columns` avisa en desarrollo: no puede no hacer nada en silencio", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderKapi(<KapiGrid viewport cols={3} data-testid="g" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/viewport.*columns/s);
  });

  it("`viewport` con `columns` no avisa", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderKapi(<KapiGrid viewport columns={12} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiGrid columns={12} viewport>
        <KapiCol span={{ xs: 12, md: 6 }}>uno</KapiCol>
        <KapiCol span={{ xs: 12, md: 6 }}>dos</KapiCol>
      </KapiGrid>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
