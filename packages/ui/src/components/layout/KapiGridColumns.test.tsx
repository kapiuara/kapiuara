import { createRef } from "react";
import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
    expect(grid.style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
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
