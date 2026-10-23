import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraToastContainer } from "./KapiuaraToastContainer";
import { kapiuaraToast, TOAST_LEAVE_MS } from "./toastStore";

const toastOf = (text: string) => screen.getByText(text).closest(".kapiuara-toast")!;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  // El store es global: se vacía antes de pasar al siguiente test.
  act(() => vi.runAllTimers());
  vi.useRealTimers();
});

describe("KapiuaraToastContainer salida (DOM)", () => {
  it("al vencer pasa a salida y se elimina en el animationend de kapiuara-toast-out", () => {
    renderKapiuara(<KapiuaraToastContainer />);
    act(() => {
      kapiuaraToast.success("Guardado", 1000);
    });
    expect(toastOf("Guardado")).toHaveClass("kapiuara-toast--in");

    act(() => vi.advanceTimersByTime(1000));
    const el = toastOf("Guardado");
    expect(el).toHaveClass("kapiuara-toast--out");

    // El fin de la animación de ENTRADA no elimina nada.
    fireEvent.animationEnd(el, { animationName: "kapiuara-toast-in" });
    expect(screen.getByText("Guardado")).toBeInTheDocument();

    fireEvent.animationEnd(el, { animationName: "kapiuara-toast-out" });
    expect(screen.queryByText("Guardado")).not.toBeInTheDocument();
  });

  it("sin animationend, el timer de respaldo lo elimina", () => {
    renderKapiuara(<KapiuaraToastContainer />);
    let id = 0;
    act(() => {
      id = kapiuaraToast.info("Hola");
    });
    act(() => kapiuaraToast.dismiss(id));
    expect(toastOf("Hola")).toHaveClass("kapiuara-toast--out");
    act(() => vi.advanceTimersByTime(TOAST_LEAVE_MS - 1));
    expect(screen.getByText("Hola")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });

  it("el botón de cerrar inicia la salida", () => {
    renderKapiuara(<KapiuaraToastContainer closeLabel="Cerrar aviso" />);
    act(() => {
      kapiuaraToast.error("Falló");
    });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(toastOf("Falló")).toHaveClass("kapiuara-toast--out");
  });

  it("sin acción solo está el botón de cerrar (llamada con string, como antes)", () => {
    renderKapiuara(<KapiuaraToastContainer />);
    act(() => {
      kapiuaraToast.info("Listo");
    });
    const toast = toastOf("Listo");
    expect(toast.querySelectorAll("button")).toHaveLength(1);
  });

  it("la acción es un botón real: ejecuta onClick, cierra el toast y no roba el foco", async () => {
    const onClick = vi.fn();
    const { container } = renderKapiuara(
      <>
        <button type="button">Antes</button>
        <KapiuaraToastContainer />
      </>
    );
    const before = screen.getByRole("button", { name: "Antes" });
    before.focus();
    act(() => {
      kapiuaraToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } });
    });
    expect(document.activeElement).toBe(before);
    const action = screen.getByRole("button", { name: "Ver trámite" });
    expect(toastOf("Trámite creado")).toContainElement(action);
    vi.useRealTimers();
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
    vi.useFakeTimers();
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toastOf("Trámite creado")).toHaveClass("kapiuara-toast--out");
  });

  it("la acción que lanza igual cierra el toast", () => {
    renderKapiuara(<KapiuaraToastContainer />);
    const onError = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", onError);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      act(() => {
        kapiuaraToast.error("Falló", {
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
      expect(toastOf("Falló")).toHaveClass("kapiuara-toast--out");
    } finally {
      consoleError.mockRestore();
      window.removeEventListener("error", onError);
    }
  });
});
