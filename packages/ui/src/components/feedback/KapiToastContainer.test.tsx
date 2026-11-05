import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiToastContainer } from "./KapiToastContainer";
import { kapiToast, toastStore, TOAST_DEFAULT_DURATION, TOAST_LEAVE_MS } from "./toastStore";
import { KapiModal } from "../overlays/KapiModal";

const toastOf = (text: string) => screen.getByText(text).closest(".kapi-toast")!;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  // El store es global: se vacía antes de pasar al siguiente test (también los persistentes).
  act(() => {
    toastStore.resume();
    toastStore.getSnapshot().forEach((t) => toastStore.dismiss(t.id));
    vi.runAllTimers();
  });
  vi.useRealTimers();
});

describe("KapiToastContainer salida (DOM)", () => {
  it("al vencer pasa a salida y se elimina en el animationend de kapi-toast-out", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.success("Guardado", 1000);
    });
    expect(toastOf("Guardado")).toHaveClass("kapi-toast--in");

    act(() => vi.advanceTimersByTime(1000));
    const el = toastOf("Guardado");
    expect(el).toHaveClass("kapi-toast--out");

    // El fin de la animación de ENTRADA no elimina nada.
    fireEvent.animationEnd(el, { animationName: "kapi-toast-in" });
    expect(screen.getByText("Guardado")).toBeInTheDocument();

    fireEvent.animationEnd(el, { animationName: "kapi-toast-out" });
    expect(screen.queryByText("Guardado")).not.toBeInTheDocument();
  });

  it("sin animationend, el timer de respaldo lo elimina", () => {
    renderKapi(<KapiToastContainer />);
    let id = 0;
    act(() => {
      id = kapiToast.info("Hola");
    });
    act(() => kapiToast.dismiss(id));
    expect(toastOf("Hola")).toHaveClass("kapi-toast--out");
    act(() => vi.advanceTimersByTime(TOAST_LEAVE_MS - 1));
    expect(screen.getByText("Hola")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });

  it("el botón de cerrar inicia la salida", () => {
    renderKapi(<KapiToastContainer closeLabel="Cerrar aviso" />);
    act(() => {
      kapiToast.danger("Falló");
    });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(toastOf("Falló")).toHaveClass("kapi-toast--out");
  });

  it("sin acción solo está el botón de cerrar (llamada con string, como antes)", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.info("Listo");
    });
    const toast = toastOf("Listo");
    expect(toast.querySelectorAll("button")).toHaveLength(1);
  });

  it("la acción es un botón real: ejecuta onClick, cierra el toast y no roba el foco", async () => {
    const onClick = vi.fn();
    const { container } = renderKapi(
      <>
        <button type="button">Antes</button>
        <KapiToastContainer />
      </>
    );
    const before = screen.getByRole("button", { name: "Antes" });
    before.focus();
    act(() => {
      kapiToast.success("Trámite creado", { action: { label: "Ver trámite", onClick } });
    });
    expect(document.activeElement).toBe(before);
    const action = screen.getByRole("button", { name: "Ver trámite" });
    expect(toastOf("Trámite creado")).toContainElement(action);
    vi.useRealTimers();
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
    vi.useFakeTimers();
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toastOf("Trámite creado")).toHaveClass("kapi-toast--out");
  });

  it("la acción que lanza igual cierra el toast", () => {
    renderKapi(<KapiToastContainer />);
    const onError = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", onError);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      act(() => {
        kapiToast.danger("Falló", {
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
      expect(toastOf("Falló")).toHaveClass("kapi-toast--out");
    } finally {
      consoleError.mockRestore();
      window.removeEventListener("error", onError);
    }
  });
});

describe("KapiToastContainer sobre modales (top layer)", () => {
  const regionOf = () => document.querySelector<HTMLElement>(".kapi-toasts")!;

  it("sin modal abierto queda en la raíz .kapi: misma clase y live region (sin popover: sin atributo)", () => {
    const { container } = renderKapi(<KapiToastContainer className="extra" id="toasts" />);
    act(() => {
      kapiToast.success("Guardado");
    });
    const region = regionOf();
    expect(region).toHaveClass("kapi-toasts", "extra");
    expect(region).toHaveAttribute("id", "toasts");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).not.toHaveAttribute("popover");
    expect(region.closest(".kapi")).toBe(container);
    expect(region.closest("dialog")).toBeNull();
    expect(region).toContainElement(screen.getByText("Guardado"));
  });

  it("con un modal abierto la región vive dentro del <dialog> (no inert) y vuelve al cerrarlo, sin re-montarse", () => {
    const view = renderKapi(
      <>
        <KapiToastContainer />
        <KapiModal open title="Editar" onClose={() => {}}>
          contenido
        </KapiModal>
      </>
    );
    const region = regionOf();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainElement(region);

    act(() => {
      kapiToast.success("Guardado", { action: { label: "Deshacer", onClick: () => {} } });
    });
    expect(dialog).toContainElement(screen.getByRole("button", { name: "Deshacer" }));

    view.rerender(
      <>
        <KapiToastContainer />
        <KapiModal open={false} title="Editar" onClose={() => {}}>
          contenido
        </KapiModal>
      </>
    );
    act(() => vi.runAllTimers());
    expect(screen.queryByRole("dialog")).toBeNull();
    // El mismo nodo (live region estable), de vuelta en la raíz.
    expect(regionOf()).toBe(region);
    expect(region.isConnected).toBe(true);
    expect(region.closest(".kapi")).toBe(view.container);
  });

  it("un segundo modal se lleva la región y al cerrarse vuelve al primero", () => {
    const Both = ({ second }: { second: boolean }) => (
      <>
        <KapiToastContainer />
        <KapiModal open title="Uno" onClose={() => {}}>
          uno
        </KapiModal>
        <KapiModal open={second} title="Dos" onClose={() => {}}>
          dos
        </KapiModal>
      </>
    );
    const view = renderKapi(<Both second={false} />);
    const first = screen.getByRole("dialog", { name: "Uno" });
    expect(first).toContainElement(regionOf());

    view.rerender(<Both second />);
    expect(screen.getByRole("dialog", { name: "Dos" })).toContainElement(regionOf());

    view.rerender(<Both second={false} />);
    act(() => vi.runAllTimers());
    expect(first).toContainElement(regionOf());
  });

  describe("con soporte de popover", () => {
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const original = {
      show: Object.getOwnPropertyDescriptor(proto, "showPopover"),
      hide: Object.getOwnPropertyDescriptor(proto, "hidePopover")
    };
    const opened = new WeakSet<Element>();
    const calls: string[] = [];
    const matches = Element.prototype.matches;

    beforeEach(() => {
      calls.length = 0;
      proto.showPopover = function (this: HTMLElement) {
        calls.push("show");
        opened.add(this);
      };
      proto.hidePopover = function (this: HTMLElement) {
        calls.push("hide");
        opened.delete(this);
      };
      vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, sel: string) {
        return sel === ":popover-open" ? opened.has(this) : matches.call(this, sel);
      });
    });
    afterEach(() => {
      vi.mocked(Element.prototype.matches).mockRestore();
      for (const [key, desc] of [
        ["showPopover", original.show],
        ["hidePopover", original.hide]
      ] as const) {
        if (desc) Object.defineProperty(proto, key, desc);
        else delete proto[key];
      }
    });

    it("se abre en la top layer al montar y se vuelve a subir al abrirse un modal y al llegar un toast", () => {
      const Host = ({ modal }: { modal: boolean }) => (
        <>
          <KapiToastContainer />
          <KapiModal open={modal} title="Editar" onClose={() => {}}>
            contenido
          </KapiModal>
        </>
      );
      const view = renderKapi(<Host modal={false} />);
      expect(regionOf()).toHaveAttribute("popover", "manual");
      expect(opened.has(regionOf())).toBe(true);

      calls.length = 0;
      view.rerender(<Host modal />);
      // Re-raise: ocultar y mostrar la deja última en la top layer, arriba del modal recién abierto.
      expect(calls.slice(-2)).toEqual(["hide", "show"]);
      expect(opened.has(regionOf())).toBe(true);

      calls.length = 0;
      act(() => {
        kapiToast.info("Hola");
      });
      expect(calls).toEqual(["hide", "show"]);
    });
  });
});

describe("KapiToastContainer API extendida", () => {
  const regionOf = () => document.querySelector<HTMLElement>(".kapi-toasts")!;

  it('kapiToast.success("x") sigue igual: tono success, solo el texto, cierra a TOAST_DEFAULT_DURATION', () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.success("Guardado");
    });
    const el = toastOf("Guardado");
    expect(el.querySelector(".kapi-toast__icon--success")).not.toBeNull();
    expect(el.querySelector(".kapi-toast__desc")).toBeNull();
    expect(el.querySelector(".kapi-spinner")).toBeNull();
    act(() => vi.advanceTimersByTime(TOAST_DEFAULT_DURATION - 1));
    expect(el).toHaveClass("kapi-toast--in");
    act(() => vi.advanceTimersByTime(1));
    expect(el).toHaveClass("kapi-toast--out");
  });

  it("forma objeto: título y descripción; los atajos también la aceptan", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.show({
        tone: "warning",
        title: "Sesión por vencer",
        description: "Guarda antes de 5 minutos."
      });
      kapiToast.success({ title: "Exportado", description: "12 filas" });
    });
    expect(toastOf("Sesión por vencer")).toContainElement(screen.getByText("Guarda antes de 5 minutos."));
    expect(toastOf("Exportado").querySelector(".kapi-toast__icon--success")).not.toBeNull();
    expect(toastOf("Exportado")).toContainElement(screen.getByText("12 filas"));
  });

  it("danger se anuncia en una región assertive estable dentro de la pila; el resto queda polite, sin role=alert", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.info("Info");
      kapiToast.danger("Error grave");
    });
    const region = regionOf();
    expect(region).toHaveAttribute("aria-live", "polite");
    const urgent = toastOf("Error grave").closest("[aria-live]")!;
    expect(urgent).not.toBe(region);
    expect(urgent).toHaveAttribute("aria-live", "assertive");
    expect(region).toContainElement(urgent as HTMLElement);
    expect(toastOf("Info").closest("[aria-live]")).toBe(region);
    expect(region.querySelector('[role="alert"]')).toBeNull();
  });

  it("la región assertive existe desde el montaje (vacía), así el primer error se anuncia", () => {
    renderKapi(<KapiToastContainer />);
    expect(regionOf().querySelector('[aria-live="assertive"]')).not.toBeNull();
  });

  it("promise: muestra el spinner mientras carga y después el resultado", async () => {
    renderKapi(<KapiToastContainer />);
    let resolve!: () => void;
    const p = new Promise<void>((r) => (resolve = r));
    act(() => {
      void kapiToast.promise(p, { loading: "Guardando…", success: "Guardado", error: "Falló" });
    });
    const el = toastOf("Guardando…");
    expect(el.querySelector(".kapi-spinner")).not.toBeNull();
    await act(async () => {
      resolve();
      await p;
    });
    expect(toastOf("Guardado").querySelector(".kapi-spinner")).toBeNull();
    expect(toastOf("Guardado").querySelector(".kapi-toast__icon--success")).not.toBeNull();
  });

  it("pausa con el puntero encima y con el foco adentro; retoma al salir", () => {
    renderKapi(
      <>
        <button type="button">Fuera</button>
        <KapiToastContainer />
      </>
    );
    act(() => {
      kapiToast.info("Aviso", { duration: 1000, action: { label: "Deshacer", onClick: () => {} } });
    });
    const region = regionOf();
    act(() => vi.advanceTimersByTime(400));
    fireEvent.pointerEnter(region);
    act(() => vi.advanceTimersByTime(5000));
    expect(toastOf("Aviso")).toHaveClass("kapi-toast--in");

    // Con el foco adentro sigue en pausa aunque el puntero se vaya.
    act(() => screen.getByRole("button", { name: "Deshacer" }).focus());
    fireEvent.pointerLeave(region);
    act(() => vi.advanceTimersByTime(5000));
    expect(toastOf("Aviso")).toHaveClass("kapi-toast--in");

    act(() => screen.getByRole("button", { name: "Fuera" }).focus());
    act(() => vi.advanceTimersByTime(599));
    expect(toastOf("Aviso")).toHaveClass("kapi-toast--in");
    act(() => vi.advanceTimersByTime(1));
    expect(toastOf("Aviso")).toHaveClass("kapi-toast--out");
  });
});
