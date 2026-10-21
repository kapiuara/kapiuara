import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyToastContainer } from "./CapyToastContainer";
import { capyToast, TOAST_LEAVE_MS } from "./toastStore";

const toastOf = (text: string) => screen.getByText(text).closest(".capy-toast")!;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  // El store es global: se vacía antes de pasar al siguiente test.
  act(() => vi.runAllTimers());
  vi.useRealTimers();
});

describe("CapyToastContainer salida (DOM)", () => {
  it("al vencer pasa a salida y se elimina en el animationend de capy-toast-out", () => {
    renderSuave(<CapyToastContainer />);
    act(() => {
      capyToast.success("Guardado", 1000);
    });
    expect(toastOf("Guardado")).toHaveClass("capy-toast--in");

    act(() => vi.advanceTimersByTime(1000));
    const el = toastOf("Guardado");
    expect(el).toHaveClass("capy-toast--out");

    // El fin de la animación de ENTRADA no elimina nada.
    fireEvent.animationEnd(el, { animationName: "capy-toast-in" });
    expect(screen.getByText("Guardado")).toBeInTheDocument();

    fireEvent.animationEnd(el, { animationName: "capy-toast-out" });
    expect(screen.queryByText("Guardado")).not.toBeInTheDocument();
  });

  it("sin animationend, el timer de respaldo lo elimina", () => {
    renderSuave(<CapyToastContainer />);
    let id = 0;
    act(() => {
      id = capyToast.info("Hola");
    });
    act(() => capyToast.dismiss(id));
    expect(toastOf("Hola")).toHaveClass("capy-toast--out");
    act(() => vi.advanceTimersByTime(TOAST_LEAVE_MS - 1));
    expect(screen.getByText("Hola")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });

  it("el botón de cerrar inicia la salida", () => {
    renderSuave(<CapyToastContainer closeLabel="Cerrar aviso" />);
    act(() => {
      capyToast.error("Falló");
    });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(toastOf("Falló")).toHaveClass("capy-toast--out");
  });

  it("sin acción solo está el botón de cerrar (llamada con string, como antes)", () => {
    renderSuave(<CapyToastContainer />);
    act(() => {
      capyToast.info("Listo");
    });
    const toast = toastOf("Listo");
    expect(toast.querySelectorAll("button")).toHaveLength(1);
  });

  it("la acción es un botón real: ejecuta onClick, cierra el toast y no roba el foco", async () => {
    const onClick = vi.fn();
    const { container } = renderSuave(
      <>
        <button type="button">Antes</button>
        <CapyToastContainer />
      </>
    );
    const before = screen.getByRole("button", { name: "Antes" });
    before.focus();
    act(() => {
      capyToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } });
    });
    expect(document.activeElement).toBe(before);
    const action = screen.getByRole("button", { name: "Ver trámite" });
    expect(toastOf("Trámite creado")).toContainElement(action);
    vi.useRealTimers();
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
    vi.useFakeTimers();
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toastOf("Trámite creado")).toHaveClass("capy-toast--out");
  });

  it("la acción que lanza igual cierra el toast", () => {
    renderSuave(<CapyToastContainer />);
    const onError = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", onError);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      act(() => {
        capyToast.error("Falló", {
          action: {
            label: "Reintentar",
            onClick: () => {
              throw new Error("boom");
            }
          }
        });
      });
      try {
        fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
      } catch {
        // Según el entorno, el error del handler se propaga o se reporta en window: da igual acá.
      }
      expect(toastOf("Falló")).toHaveClass("capy-toast--out");
    } finally {
      consoleError.mockRestore();
      window.removeEventListener("error", onError);
    }
  });
});
