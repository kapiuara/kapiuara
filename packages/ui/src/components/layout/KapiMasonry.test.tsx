import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiMasonry } from "./KapiMasonry";

/*
 * jsdom no tiene layout ni carga el CSS del componente. Se simulan dos cosas, sólo para los ítems del
 * masonry:
 *  - el alto: `getBoundingClientRect` lee `data-h` del hijo que el ítem envuelve;
 *  - la separación: el `margin-bottom` del ítem, que en producción sale de `KapiMasonry.css`.
 * Y se reemplaza `ResizeObserver` por uno controlable, para disparar "el alto de ESTE ítem cambió".
 * Lo que esto NO prueba: que las tarjetas queden sin huecos ni superpuestas, eso lo mide el navegador
 * (ver la corrida con Playwright) y la regresión visual.
 */

const GAP = 12;

type Fake = {
  callback: ResizeObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
};

let observers: Fake[] = [];

class FakeResizeObserver {
  private readonly fake: Fake;
  constructor(callback: ResizeObserverCallback) {
    this.fake = { callback, observed: new Set(), disconnected: false };
    observers.push(this.fake);
  }
  observe(el: Element) {
    this.fake.observed.add(el);
  }
  unobserve(el: Element) {
    this.fake.observed.delete(el);
  }
  disconnect() {
    this.fake.disconnected = true;
    this.fake.observed.clear();
  }
}

const itemOf = (child: Element): HTMLElement => child.closest<HTMLElement>(".kapi-masonry__item")!;
const itemsOf = (grid: Element): HTMLElement[] => [...grid.children] as HTMLElement[];
const grid = (): HTMLElement => document.querySelector<HTMLElement>(".kapi-masonry")!;
const spans = (): string[] => itemsOf(grid()).map((el) => el.style.gridRowEnd);

/** Dispara el callback del observer vivo, como cuando un ítem cambia de alto. */
const notifyResize = () =>
  act(() => {
    for (const o of observers.filter((x) => !x.disconnected)) o.callback([], {} as ResizeObserver);
  });

let style: HTMLStyleElement;
let originalRect: typeof Element.prototype.getBoundingClientRect;
const original = globalThis.ResizeObserver;

beforeEach(() => {
  observers = [];
  globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
  style = document.head.appendChild(document.createElement("style"));
  style.textContent = `.kapi-masonry__item { margin-bottom: ${GAP}px; }`;
  originalRect = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const h = this.classList.contains("kapi-masonry__item")
      ? Number.parseFloat((this.firstElementChild as HTMLElement | null)?.dataset.h ?? "0")
      : 0;
    return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: h, width: 100, height: h, toJSON: () => ({}) };
  };
});

afterEach(() => {
  style.remove();
  Element.prototype.getBoundingClientRect = originalRect;
  globalThis.ResizeObserver = original;
  vi.restoreAllMocks();
});

const Card = ({ n, h }: { n: number; h: number }) => (
  <article data-h={h} data-n={n}>
    Tarjeta {n}
  </article>
);

describe("KapiMasonry (DOM)", () => {
  it("los hijos quedan en orden y como hijos directos de UN mismo contenedor, sin contenedores de columna", () => {
    // Es la propiedad que justifica el diseño: con `columns` o con N columnas en JS el DOM quedaría
    // col-major (1, 3, 5 / 2, 4, 6) y el tabulador no seguiría el orden visual.
    const { container } = renderKapi(
      <KapiMasonry cols={2}>
        <Card n={1} h={40} />
        <Card n={2} h={200} />
        <Card n={3} h={90} />
        <Card n={4} h={20} />
        <Card n={5} h={150} />
        <Card n={6} h={60} />
      </KapiMasonry>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toBe(grid());
    const children = itemsOf(root);
    expect(children).toHaveLength(6);
    // Todo hijo directo es un ítem de la grilla y contiene exactamente una tarjeta.
    for (const child of children) {
      expect(child).toHaveClass("kapi-masonry__item");
      expect(child.children).toHaveLength(1);
    }
    // El orden del DOM es el de los hijos, por filas: 1, 2 / 3, 4 / 5, 6.
    expect(children.map((el) => el.firstElementChild?.getAttribute("data-n"))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6"
    ]);
    // Y no hay ninguna capa intermedia de columnas: las tarjetas están a un solo nivel del contenedor.
    expect(root.querySelectorAll("article")).toHaveLength(6);
    expect([...root.querySelectorAll("article")].every((a) => a.parentElement?.parentElement === root)).toBe(
      true
    );
  });

  it("el orden de tabulación es el del DOM (un solo contenedor)", async () => {
    const { user } = renderKapi(
      <KapiMasonry>
        {[1, 2, 3, 4].map((n) => (
          <button key={n} type="button" data-h={n * 30}>
            Botón {n}
          </button>
        ))}
      </KapiMasonry>
    );
    for (const n of [1, 2, 3, 4]) {
      await user.tab();
      expect(screen.getByRole("button", { name: `Botón ${n}` })).toHaveFocus();
    }
  });

  it("un alto medido se traduce en `span N` con N = ceil((alto + gap) / rowUnit)", () => {
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
        <Card n={2} h={100} />
        <Card n={3} h={7} />
      </KapiMasonry>
    );
    // (40+12)/8 = 6.5 → 7; (100+12)/8 = 14; (7+12)/8 = 2.375 → 3.
    expect(spans()).toEqual(["span 7", "span 14", "span 3"]);
    expect(grid()).toHaveClass("is-measured");
  });

  it("rowUnit cambia el grano de la cuenta y se publica como variable de la grilla", () => {
    renderKapi(
      <KapiMasonry rowUnit={4}>
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    // (40+12)/4 = 13.
    expect(spans()).toEqual(["span 13"]);
    expect(grid().style.getPropertyValue("--kapi-masonry-row")).toBe("4px");
  });

  it("sin medición (alto 0, como en jsdom o display:none) todos quedan en span 1 y la grilla no se declara medida", () => {
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={0} />
        <Card n={2} h={0} />
        <Card n={3} h={0} />
      </KapiMasonry>
    );
    expect(spans()).toEqual(["span 1", "span 1", "span 1"]);
    // Sin `is-measured` las filas son `auto`: una grilla normal, no 8px de fila con ítems desbordados.
    expect(grid()).not.toHaveClass("is-measured");
  });

  it("sin ResizeObserver mide una vez y no se rompe", () => {
    // @ts-expect-error simula un entorno sin ResizeObserver
    delete globalThis.ResizeObserver;
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
        <Card n={2} h={100} />
      </KapiMasonry>
    );
    expect(spans()).toEqual(["span 7", "span 14"]);
  });

  it("una separación que no se puede leer degrada a span 1 (nunca NaN ni 0)", () => {
    // Un navegador siempre devuelve px; esto cubre un entorno que no devuelve nada legible.
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ marginBottom: "" } as CSSStyleDeclaration);
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
        <Card n={2} h={100} />
      </KapiMasonry>
    );
    expect(spans()).toEqual(["span 1", "span 1"]);
    expect(spans().join()).not.toMatch(/NaN|span 0/);
  });

  it("un rowUnit inválido no publica la variable y deja span 1", () => {
    renderKapi(
      <KapiMasonry rowUnit={0}>
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    expect(grid().style.getPropertyValue("--kapi-masonry-row")).toBe("");
    expect(spans()).toEqual(["span 1"]);
  });

  it("observa CADA ítem y no el contenedor: el alto de un ítem puede cambiar sin que cambie el contenedor", () => {
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
        <Card n={2} h={100} />
        <Card n={3} h={7} />
      </KapiMasonry>
    );
    const live = observers.filter((o) => !o.disconnected);
    expect(live).toHaveLength(1);
    const observed = [...live[0]!.observed];
    expect(observed).toEqual(itemsOf(grid()));
    expect(observed).not.toContain(grid());
  });

  it("cuando cambia el alto de un ítem (webfont, imagen) re-empaqueta sólo ese ítem", () => {
    renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
        <Card n={2} h={100} />
      </KapiMasonry>
    );
    expect(spans()).toEqual(["span 7", "span 14"]);
    // Entra la webfont: la tarjeta 2 pasa de 100 a 132px y el contenedor no cambió de tamaño.
    screen.getByText("Tarjeta 2").dataset.h = "132";
    notifyResize();
    // (132+12)/8 = 18.
    expect(spans()).toEqual(["span 7", "span 18"]);
  });

  it("al sumar un hijo lo observa; al quitarlo deja de observarlo", () => {
    const { rerender } = renderKapi(
      <KapiMasonry>
        <Card key="a" n={1} h={40} />
      </KapiMasonry>
    );
    const live = () => observers.filter((o) => !o.disconnected)[0]!;
    expect(live().observed.size).toBe(1);
    rerender(
      <KapiMasonry>
        <Card key="a" n={1} h={40} />
        <Card key="b" n={2} h={100} />
      </KapiMasonry>
    );
    expect(live().observed.size).toBe(2);
    expect(spans()).toEqual(["span 7", "span 14"]);
    rerender(
      <KapiMasonry>
        <Card key="b" n={2} h={100} />
      </KapiMasonry>
    );
    expect(live().observed.size).toBe(1);
    expect(spans()).toEqual(["span 14"]);
  });

  it("al desmontar desconecta el observer", () => {
    const { unmount } = renderKapi(
      <KapiMasonry>
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    unmount();
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });

  it("hijos vacíos (null, false) no generan ítems", () => {
    renderKapi(
      <KapiMasonry>
        {null}
        <Card n={1} h={40} />
        {false}
        <Card n={2} h={40} />
      </KapiMasonry>
    );
    expect(itemsOf(grid())).toHaveLength(2);
    expect(itemOf(screen.getByText("Tarjeta 2"))).toBe(itemsOf(grid())[1]);
  });

  it("passthrough: className, style, id y atributos nativos llegan a la grilla", () => {
    const ref = vi.fn();
    renderKapi(
      <KapiMasonry
        id="m"
        className="extra"
        style={{ color: "red" }}
        data-testid="grid"
        aria-label="Tarjetas"
        role="region"
        ref={ref}
      >
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    const el = screen.getByTestId("grid");
    expect(el).toHaveAttribute("id", "m");
    expect(el).toHaveClass("kapi-masonry", "extra");
    expect(el).toHaveStyle({ color: "rgb(255, 0, 0)" });
    expect(el).toHaveAccessibleName("Tarjetas");
    expect(ref).toHaveBeenCalledWith(el);
  });

  it("gap, cols y min se publican como variable y plantilla de columnas; el style del consumidor gana", () => {
    const { rerender } = renderKapi(
      <KapiMasonry gap={20} cols={3}>
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    expect(grid().style.getPropertyValue("--kapi-masonry-gap")).toBe("20px");
    // El valor AUTORADO es `minmax(0, 1fr)` y lo fija `layoutPrimitives.test.ts` sobre la función
    // pura. Acá se lee del CSSOM, que desde jsdom 31 serializa el cero con unidad (`0px`).
    // La diferencia es del serializador, no de la librería.
    expect(grid().style.gridTemplateColumns).toBe("repeat(3, minmax(0px, 1fr))");
    rerender(
      <KapiMasonry gap="1rem" min={180} style={{ gridTemplateColumns: "1fr" }}>
        <Card n={1} h={40} />
      </KapiMasonry>
    );
    expect(grid().style.getPropertyValue("--kapi-masonry-gap")).toBe("1rem");
    expect(grid().style.gridTemplateColumns).toBe("1fr");
  });

  it("sin accesibilidad rota", async () => {
    const { container } = renderKapi(
      <KapiMasonry aria-label="Tarjetas" role="region">
        <Card n={1} h={40} />
        <Card n={2} h={100} />
        <Card n={3} h={7} />
      </KapiMasonry>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
