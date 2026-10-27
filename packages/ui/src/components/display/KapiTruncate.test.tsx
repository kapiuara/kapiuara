import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTruncate } from "./KapiTruncate";

// jsdom no hace layout: `scrollWidth` y `clientWidth` son 0 para todo. Se falsean en el prototipo para
// poder probar las dos ramas; sin esto el componente nunca detectaría truncado y el test no diría nada.
const fakeMetrics = (scrollWidth: number, clientWidth: number) => {
  const sw = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
  const cw = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
  Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, value: scrollWidth });
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, value: clientWidth });
  return () => {
    if (sw) Object.defineProperty(Element.prototype, "scrollWidth", sw);
    if (cw) Object.defineProperty(Element.prototype, "clientWidth", cw);
  };
};

let restore: (() => void) | undefined;
afterEach(() => {
  restore?.();
  restore = undefined;
});

const LARGO = "Constancia de alumno regular con detalle de materias aprobadas";

describe("KapiTruncate (DOM)", () => {
  it("sin truncado no monta el tooltip: repetir un texto que ya se lee es ruido", async () => {
    restore = fakeMetrics(100, 400);
    const { container } = renderKapi(<KapiTruncate text="Corto" />);
    expect(screen.getByText("Corto")).toBeInTheDocument();
    expect(container.querySelector(".kapi-tip")).toBeNull();
    expect(container.querySelector(".kapi-truncate")).not.toHaveAttribute("data-truncated");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con truncado monta el tooltip con el texto completo", async () => {
    restore = fakeMetrics(600, 120);
    const { container } = renderKapi(<KapiTruncate text={LARGO} />);
    expect(container.querySelector(".kapi-truncate")).toHaveAttribute("data-truncated", "true");
    // La burbuja es `popover="manual"`: existe pero está oculta hasta que se abre, así que `getByRole`
    // la excluye sin `hidden`.
    expect(screen.getByRole("tooltip", { hidden: true })).toHaveTextContent(LARGO);
    expect(await axe(container)).toHaveNoViolations();
  });

  // El texto completo está en el DOM siempre, truncado o no: el ellipsis es visual y no debe
  // esconderle nada a un lector de pantalla.
  it("el texto completo queda en el árbol de accesibilidad aunque esté cortado", () => {
    restore = fakeMetrics(600, 120);
    renderKapi(<KapiTruncate text={LARGO} />);
    expect(screen.getAllByText(LARGO).length).toBeGreaterThan(0);
  });

  it("no entra al orden de tabulación salvo que se pida", () => {
    restore = fakeMetrics(600, 120);
    const { container, unmount } = renderKapi(<KapiTruncate text={LARGO} />);
    expect(container.querySelector(".kapi-truncate__text")).not.toHaveAttribute("tabindex");
    unmount();
    const second = renderKapi(<KapiTruncate text={LARGO} focusable />);
    expect(second.container.querySelector(".kapi-truncate__text")).toHaveAttribute("tabindex", "0");
  });

  it("pasa className, id y data-* al contenedor", () => {
    restore = fakeMetrics(100, 400);
    const { container } = renderKapi(<KapiTruncate text="Corto" id="t1" className="mio" data-x="1" />);
    const host = container.querySelector("#t1");
    expect(host).toHaveClass("kapi-truncate", "mio");
    expect(host).toHaveAttribute("data-x", "1");
  });
});
