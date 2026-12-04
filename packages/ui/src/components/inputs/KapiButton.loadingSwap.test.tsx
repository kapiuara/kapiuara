/*
 * Cambio animado de KapiButton entre el contenido y el spinner.
 *
 * jsdom no aplica CSS ni dispara `transitionend` solo. `stubSwapCss` hace de la hoja: le da al
 * contenido (`.kapi-btn__content`) del botón que vuelve de cargar la transición que define
 * KapiButton.css, y el `transitionend` se dispara a mano. Se prueba la máquina de estados (cargando →
 * volviendo → normal), el atajo de movimiento reducido y que el ancho no dependa del estado (el
 * contenido sigue en el flujo); que la animación se vea es de la regresión visual.
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiButton } from "./KapiButton";

const realGetComputedStyle = window.getComputedStyle.bind(window);

const stubSwapCss = () =>
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
    const real = realGetComputedStyle(el, pseudo);
    if (!el.classList.contains("kapi-btn__content")) return real;
    const swap: Record<string, string> = {
      animationDuration: "0s",
      animationDelay: "0s",
      transitionDuration: "0.25s, 0.25s",
      transitionDelay: "0s"
    };
    return new Proxy(real, {
      get: (t, k) => {
        if (typeof k === "string" && k in swap) return swap[k];
        const v: unknown = Reflect.get(t, k, t);
        return typeof v === "function" ? v.bind(t) : v;
      }
    });
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const parts = (button: HTMLElement) => ({
  spinner: button.querySelector(".kapi-btn__spinner"),
  content: button.querySelector(".kapi-btn__content")
});

describe("KapiButton · cambio animado de loading", () => {
  it("sin loading no dibuja partes: el markup de un botón normal no cambia", () => {
    renderKapi(<KapiButton>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(parts(button)).toEqual({ spinner: null, content: null });
    expect(button.className).not.toMatch(/is-(un)?loading/);
  });

  it("al terminar conserva las partes con is-unloading hasta el transitionend del contenido", () => {
    stubSwapCss();
    const { rerender } = renderKapi(<KapiButton loading>Guardar</KapiButton>);
    rerender(<KapiButton loading={false}>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    // Ya no está ocupado: vuelve a ser clickeable aunque el contenido siga entrando.
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute("aria-busy");
    expect(button).toHaveClass("is-unloading");
    expect(button).not.toHaveClass("is-loading");
    const { spinner, content } = parts(button);
    expect(spinner).toHaveAttribute("aria-hidden", "true");
    expect(content).toHaveTextContent("Guardar");

    // El fin de la transición del spinner (un hijo) no cierra: sólo el del contenido.
    fireEvent.transitionEnd(spinner!);
    expect(button).toHaveClass("is-unloading");
    fireEvent.transitionEnd(content!);
    expect(button).not.toHaveClass("is-unloading");
    expect(parts(button)).toEqual({ spinner: null, content: null });
    expect(button).toHaveTextContent("Guardar");
  });

  it("si el transitionend no llega, el timer de respaldo cierra igual", () => {
    vi.useFakeTimers();
    stubSwapCss();
    const { rerender } = renderKapi(<KapiButton loading>Guardar</KapiButton>);
    rerender(<KapiButton loading={false}>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveClass("is-unloading");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(button).not.toHaveClass("is-unloading");
  });

  it("volver a cargar en plena salida retoma el estado de carga", () => {
    stubSwapCss();
    const { rerender } = renderKapi(<KapiButton loading>Guardar</KapiButton>);
    rerender(<KapiButton loading={false}>Guardar</KapiButton>);
    rerender(<KapiButton loading>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveClass("is-loading");
    expect(button).not.toHaveClass("is-unloading");
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it('con data-motion="reduced" el cambio es instantáneo: no queda is-unloading', () => {
    stubSwapCss();
    const { container, rerender } = renderKapi(<KapiButton loading>Guardar</KapiButton>);
    (container as HTMLElement).setAttribute("data-motion", "reduced");
    rerender(<KapiButton loading={false}>Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).not.toHaveClass("is-unloading");
    expect(parts(button)).toEqual({ spinner: null, content: null });
  });

  it("con render también vuelve animado y conserva la clase del consumidor", () => {
    stubSwapCss();
    const { rerender } = renderKapi(
      <KapiButton loading className="mio" render={<a href="/x" />}>
        Ir
      </KapiButton>
    );
    rerender(
      <KapiButton loading={false} className="mio" render={<a href="/x" />}>
        Ir
      </KapiButton>
    );
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link).toHaveClass("is-unloading", "mio");
    expect(link).not.toHaveAttribute("aria-disabled");
  });
});
