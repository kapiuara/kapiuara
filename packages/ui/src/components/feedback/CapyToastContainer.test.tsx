import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { vi } from "vitest";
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
});
