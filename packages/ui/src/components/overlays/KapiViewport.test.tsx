import { fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiViewport } from "./KapiViewport";

/** jsdom no hace layout: se fija el rect del marco a mano para que haya algo que medir. */
const conMarco = (w = 200, h = 200) => {
  const rect = {
    width: w,
    height: h,
    top: 0,
    left: 0,
    right: w,
    bottom: h,
    x: 0,
    y: 0,
    toJSON: () => ({})
  } as DOMRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect);
};

describe("KapiViewport", () => {
  it("dibuja los controles con nombre accesible", () => {
    const { getByRole } = renderKapi(
      <KapiViewport contentWidth={400} contentHeight={400}>
        <img alt="Plano" src="data:," />
      </KapiViewport>
    );
    for (const nombre of ["Acercar", "Alejar", "Ajustar a la pantalla", "Pantalla completa"]) {
      expect(getByRole("button", { name: nombre })).toBeInTheDocument();
    }
  });

  it("`hideControls` los saca, y `hideFullscreen` saca sólo ese", () => {
    const sin = renderKapi(
      <KapiViewport contentWidth={400} contentHeight={400} hideControls>
        <span />
      </KapiViewport>
    );
    expect(sin.queryByRole("button")).toBeNull();
    sin.unmount();

    const parcial = renderKapi(
      <KapiViewport contentWidth={400} contentHeight={400} hideFullscreen>
        <span />
      </KapiViewport>
    );
    expect(parcial.queryByRole("button", { name: "Pantalla completa" })).toBeNull();
    expect(parcial.getByRole("button", { name: "Acercar" })).toBeInTheDocument();
  });

  it("el botón de acercar sube la escala y avisa", () => {
    const onStateChange = vi.fn();
    const { getByRole } = renderKapi(
      <KapiViewport
        contentWidth={400}
        contentHeight={400}
        defaultState={{ scale: 1, x: 0, y: 0 }}
        onStateChange={onStateChange}
      >
        <span />
      </KapiViewport>
    );
    fireEvent.click(getByRole("button", { name: "Acercar" }));
    expect(onStateChange).toHaveBeenCalled();
    expect(onStateChange.mock.calls.at(-1)?.[0].scale).toBeGreaterThan(1);
  });

  it("alejar no baja del mínimo, y el botón se apaga ahí", () => {
    const { getByRole } = renderKapi(
      <KapiViewport
        contentWidth={400}
        contentHeight={400}
        minScale={1}
        defaultState={{ scale: 1, x: 0, y: 0 }}
      >
        <span />
      </KapiViewport>
    );
    expect(getByRole("button", { name: "Alejar" })).toBeDisabled();
  });

  it("la rueda y el botón dan EL MISMO paso", () => {
    // Si no, un gesto de trackpad y tres clics en `+` dejarían escalas distintas y `Ajustar`
    // volvería a un lugar que no coincide con ninguna.
    const porBoton = vi.fn();
    const conBoton = renderKapi(
      <KapiViewport
        contentWidth={400}
        contentHeight={400}
        defaultState={{ scale: 1, x: 0, y: 0 }}
        onStateChange={porBoton}
      >
        <span data-testid="c" />
      </KapiViewport>
    );
    fireEvent.click(conBoton.getByRole("button", { name: "Acercar" }));
    const escalaBoton = porBoton.mock.calls.at(-1)?.[0].scale;
    conBoton.unmount();

    const porRueda = vi.fn();
    const conRueda = renderKapi(
      <KapiViewport
        contentWidth={400}
        contentHeight={400}
        defaultState={{ scale: 1, x: 0, y: 0 }}
        onStateChange={porRueda}
      >
        <span data-testid="c" />
      </KapiViewport>
    );
    fireEvent.wheel(conRueda.container.querySelector(".kapi-viewport__stage")!, { deltaY: -1 });
    expect(porRueda.mock.calls.at(-1)?.[0].scale).toBe(escalaBoton);
  });

  it("controlado desde afuera, el estado lo manda el consumidor", () => {
    const { container, rerender } = renderKapi(
      <KapiViewport contentWidth={400} contentHeight={400} state={{ scale: 2, x: 0, y: 0 }}>
        <span />
      </KapiViewport>
    );
    const stage = () => container.querySelector(".kapi-viewport__stage") as HTMLElement;
    expect(stage().style.transform).toContain("scale(2)");

    rerender(
      <KapiViewport contentWidth={400} contentHeight={400} state={{ scale: 3, x: 10, y: 0 }}>
        <span />
      </KapiViewport>
    );
    expect(stage().style.transform).toContain("scale(3)");
  });

  it("el arrastre corre el contenido cuando es más grande que el marco", () => {
    conMarco(200, 200);
    const onStateChange = vi.fn();
    const { container } = renderKapi(
      <KapiViewport
        contentWidth={1000}
        contentHeight={1000}
        defaultState={{ scale: 1, x: 0, y: 0 }}
        onStateChange={onStateChange}
      >
        <span />
      </KapiViewport>
    );
    const stage = container.querySelector(".kapi-viewport__stage") as HTMLElement;
    stage.setPointerCapture = vi.fn();

    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 130, clientY: 100 });
    expect(onStateChange.mock.calls.at(-1)?.[0].x).toBe(30);

    fireEvent.pointerUp(stage, { pointerId: 1 });
    vi.restoreAllMocks();
  });

  it("sin violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiViewport contentWidth={400} contentHeight={400} aria-label="Plano del edificio">
        <img alt="Plano" src="data:," />
      </KapiViewport>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
