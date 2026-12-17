import { act } from "react";
import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";

/*
 * Acomodar las acciones NO debe volver a medir mientras el alto anima.
 *
 * Al colapsar transicionan el `padding` del header, el `font-size` del título y el `gap` de los
 * botones de acción. El observer que acomoda las acciones mira el mismo elemento que anima, así que
 * sin un guard de ancho dispara en CADA frame y mide un estado intermedio que no existe. Los anchos
 * se guardan en un ref que sobrevive a la animación, de modo que la cabecera queda mal DESPUÉS de
 * que termina: las acciones entran y salen del ⋯ en pleno scroll.
 *
 * Sin layout en jsdom: los anchos se simulan por clase y `actionWidth` los cambia a mitad de la
 * animación, que es lo que el guard tiene que ignorar.
 */
let headerWidth = 0;
let actionWidth = 120;

type Observador = { cb: ResizeObserverCallback; el: Element; ro: ResizeObserver };
let observadores: Observador[] = [];

class ResizeObserverControlable implements ResizeObserver {
  constructor(private readonly cb: ResizeObserverCallback) {}
  observe(el: Element) {
    observadores.push({ cb: this.cb, el, ro: this });
  }
  unobserve() {}
  disconnect() {
    observadores = observadores.filter((o) => o.ro !== this);
  }
}

/** Dispara todos los observers vivos con el tamaño dado, como haría el navegador. */
const notificar = (inlineSize: number, blockSize: number) => {
  act(() => {
    for (const { cb, el, ro } of [...observadores]) {
      const entry = {
        target: el,
        borderBoxSize: [{ inlineSize, blockSize }],
        contentBoxSize: [{ inlineSize, blockSize }],
        devicePixelContentBoxSize: [{ inlineSize, blockSize }],
        contentRect: { width: inlineSize, height: blockSize } as DOMRectReadOnly
      } as unknown as ResizeObserverEntry;
      cb([entry], ro);
    }
  });
};

const rectOriginal = HTMLElement.prototype.getBoundingClientRect;
const roOriginal = globalThis.ResizeObserver;

beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const width = this.classList.contains("kapi-pageheader")
      ? headerWidth
      : this.classList.contains("kapi-overflow")
        ? 40
        : this.parentElement?.classList.contains("kapi-pageheader__actions")
          ? actionWidth
          : 0;
    return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
  };
  globalThis.ResizeObserver = ResizeObserverControlable as unknown as typeof ResizeObserver;
});

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = rectOriginal;
  globalThis.ResizeObserver = roOriginal;
  observadores = [];
  headerWidth = 0;
  actionWidth = 120;
});

const actions = (
  <>
    <button type="button">Exportar</button>
    <button type="button">Clonar</button>
    <button type="button">Cambiar estado</button>
    <button type="button">Nueva designación</button>
  </>
);

const enVista = () =>
  ["Exportar", "Clonar", "Cambiar estado", "Nueva designación"].filter(
    (name) => screen.queryByRole("button", { name }) !== null
  );

describe("KapiPageHeader · acomodar las acciones no mide a mitad del colapso", () => {
  it("un cambio de ALTO no reacomoda las acciones, aunque midan distinto en ese frame", () => {
    headerWidth = 700; // 420 para acciones: entran tres de 120 más el ⋯, no las cuatro
    renderKapi(<KapiPageHeader title="Carrera" actions={actions} />);
    notificar(700, 96); // el navegador notifica al empezar a observar
    const antes = enVista();
    expect(antes).not.toContain("Exportar");
    expect(antes).toContain("Nueva designación");

    // A mitad del colapso el `gap: 0` de los botones los deja más angostos y el header más bajo.
    // Con los anchos de ese frame entrarían las cuatro, así que sin el guard una acción vuelve del ⋯.
    actionWidth = 60;
    notificar(700, 72);
    notificar(700, 56);
    notificar(700, 48);

    expect(enVista()).toEqual(antes);
  });

  it("un cambio de ANCHO sí reacomoda: el guard no apaga la función", () => {
    headerWidth = 700;
    renderKapi(<KapiPageHeader title="Carrera" actions={actions} />);
    notificar(700, 96);
    expect(enVista()).not.toContain("Exportar");

    // La ventana se agranda de verdad: ahora entran las cuatro y ninguna queda en el ⋯.
    headerWidth = 1400;
    notificar(1400, 96);

    expect(enVista()).toContain("Exportar");
    expect(screen.queryByRole("button", { name: "Más acciones" })).not.toBeInTheDocument();
  });
});
