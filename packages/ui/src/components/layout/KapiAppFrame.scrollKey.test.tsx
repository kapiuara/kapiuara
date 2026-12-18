import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KapiAppFrame } from "./KapiAppFrame";

/**
 * `scrollKey`: un cambio de pantalla lleva arriba el scroll del que el marco es dueño.
 *
 * Con `layout="flow"` el único que scrollea es el contenido, y ni el router ni el navegador lo
 * tocan nunca: sólo resetean la ventana, que en ese modo no se mueve. Así, una página nueva se
 * abría a la altura en que había quedado la anterior. jsdom no tiene layout: la posición de
 * scroll es estado del elemento y `window.scrollTo` es un espía.
 */
const contentOf = (container: HTMLElement) => {
  const el = container.querySelector<HTMLElement>(".kapi-frame__content");
  if (!el) throw new Error("el marco no dibujó su contenido");
  return el;
};

const spyWindowScroll = () => vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("KapiAppFrame scrollKey", () => {
  it("en flow, una clave nueva lleva el contenido arriba", () => {
    const { container, rerender } = render(<KapiAppFrame scrollKey="/a">page a</KapiAppFrame>);
    const content = contentOf(container);
    content.scrollTop = 480;

    rerender(<KapiAppFrame scrollKey="/b">page b</KapiAppFrame>);

    expect(content.scrollTop).toBe(0);
  });

  it("en flow no mueve la ventana, que ahí no es la que scrollea", () => {
    const scroll = spyWindowScroll();
    const { rerender } = render(<KapiAppFrame scrollKey="/a">a</KapiAppFrame>);
    rerender(<KapiAppFrame scrollKey="/b">b</KapiAppFrame>);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("en fixed, una clave nueva lleva el documento arriba", () => {
    const scroll = spyWindowScroll();
    const { rerender } = render(
      <KapiAppFrame layout="fixed" scrollKey="/a">
        a
      </KapiAppFrame>
    );
    rerender(
      <KapiAppFrame layout="fixed" scrollKey="/b">
        b
      </KapiAppFrame>
    );
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("el primer render no scrollea: la posición inicial es del navegador", () => {
    const scroll = spyWindowScroll();
    render(
      <KapiAppFrame layout="fixed" scrollKey="/a">
        a
      </KapiAppFrame>
    );
    expect(scroll).not.toHaveBeenCalled();
  });

  it("un re-render con la misma clave conserva la posición (un filtro, un cambio de estado)", () => {
    const { container, rerender } = render(<KapiAppFrame scrollKey="/a">one</KapiAppFrame>);
    const content = contentOf(container);
    content.scrollTop = 300;

    rerender(
      <KapiAppFrame scrollKey="/a" contentPadding="2rem">
        two
      </KapiAppFrame>
    );

    expect(content.scrollTop).toBe(300);
  });

  it("sin scrollKey no cambia nada: el marco nunca mueve el scroll por su cuenta", () => {
    const scroll = spyWindowScroll();
    const { container, rerender } = render(<KapiAppFrame>one</KapiAppFrame>);
    const content = contentOf(container);
    content.scrollTop = 300;

    rerender(<KapiAppFrame contentPadding="2rem">two</KapiAppFrame>);

    expect(content.scrollTop).toBe(300);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("funciona con cualquier elemento de contenido (contentAs) y con claves numéricas", () => {
    const { container, rerender } = render(
      <KapiAppFrame contentAs="div" scrollKey={1}>
        a
      </KapiAppFrame>
    );
    const content = contentOf(container);
    content.scrollTop = 120;

    rerender(
      <KapiAppFrame contentAs="div" scrollKey={2}>
        b
      </KapiAppFrame>
    );

    expect(content.scrollTop).toBe(0);
  });

  it("no mueve el foco: adónde va al cambiar de ruta lo decide la app", () => {
    const { rerender } = render(
      <>
        <button type="button">afuera</button>
        <KapiAppFrame scrollKey="/a">a</KapiAppFrame>
      </>
    );
    const button = document.querySelector("button");
    button?.focus();

    rerender(
      <>
        <button type="button">afuera</button>
        <KapiAppFrame scrollKey="/b">b</KapiAppFrame>
      </>
    );

    expect(document.activeElement).toBe(button);
  });
});
