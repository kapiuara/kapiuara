/*
 * Salida animada del panel compañero de KapiOffcanvas (`useExitPresence`).
 *
 * jsdom no aplica CSS ni dispara `animationend`: `stubExitCss` hace de hoja de estilos (150ms de
 * animación para el compañero con `data-closing`) y el evento se dispara a mano. Esto prueba la
 * máquina de estados (montado → saliendo → desmontado); que la animación se vea es revisión manual.
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiOffcanvas } from "./KapiOffcanvas";
import { EXIT_SAFETY_MARGIN_MS } from "./exitPresenceLogic";

const realGetComputedStyle = window.getComputedStyle.bind(window);

const stubExitCss = (duration = "0.15s") =>
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
    const real = realGetComputedStyle(el, pseudo);
    if (!el.hasAttribute("data-closing")) return real;
    const exit: Record<string, string> = {
      animationDuration: duration,
      animationDelay: "0s",
      transitionDuration: "0s",
      transitionDelay: "0s"
    };
    return new Proxy(real, {
      get: (t, k) => {
        if (typeof k === "string" && k in exit) return exit[k];
        const v: unknown = Reflect.get(t, k, t);
        return typeof v === "function" ? v.bind(t) : v;
      }
    });
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const ui = (companionOpen: boolean, open = true) => (
  <KapiOffcanvas
    open={open}
    onClose={() => {}}
    title="Principal"
    companion={{ open: companionOpen, title: "Desglose", children: <p>Detalle</p> }}
  >
    <p>Cuerpo</p>
  </KapiOffcanvas>
);

const companion = () => screen.queryByRole("complementary", { hidden: true });

describe("salida del compañero de KapiOffcanvas", () => {
  it("sigue en el DOM con data-closing hasta el animationend del propio panel", () => {
    stubExitCss();
    const { rerender } = renderKapi(ui(true));
    expect(companion()).toBeInTheDocument();
    rerender(ui(false));
    expect(companion()).toBeInTheDocument();
    expect(companion()).toHaveAttribute("data-closing");
    // El dock sigue en flex mientras sale: el layout no salta.
    expect(document.querySelector(".kapi-offc__dock--companion")).toBeInTheDocument();
    fireEvent.animationEnd(screen.getByText("Detalle"));
    expect(companion()).toBeInTheDocument();
    fireEvent.animationEnd(companion()!);
    expect(companion()).not.toBeInTheDocument();
    expect(document.querySelector(".kapi-offc__dock--companion")).not.toBeInTheDocument();
  });

  it("el panel principal no se remonta al cerrar el compañero", () => {
    stubExitCss();
    const { rerender } = renderKapi(ui(true));
    const main = screen.getByText("Cuerpo");
    rerender(ui(false));
    fireEvent.animationEnd(companion()!);
    expect(screen.getByText("Cuerpo")).toBe(main);
  });

  it("si el animationend nunca llega, el timer derivado del CSS lo desmonta", () => {
    stubExitCss();
    vi.useFakeTimers();
    const { rerender } = renderKapi(ui(true));
    rerender(ui(false));
    act(() => {
      vi.advanceTimersByTime(150 + EXIT_SAFETY_MARGIN_MS - 1);
    });
    expect(companion()).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(companion()).not.toBeInTheDocument();
  });

  it("con data-motion=reduced se desmonta en el acto", () => {
    stubExitCss();
    const { rerender } = renderKapi(ui(true));
    document.querySelector(".kapi")?.setAttribute("data-motion", "reduced");
    rerender(ui(false));
    expect(companion()).not.toBeInTheDocument();
  });

  it("con duración computada 0 se desmonta en el acto (no espera un evento que no llega)", () => {
    stubExitCss("0s");
    const { rerender } = renderKapi(ui(true));
    rerender(ui(false));
    expect(companion()).not.toBeInTheDocument();
  });

  it("si el padre cierra el drawer con el compañero abierto, no queda colgado", () => {
    const { rerender } = renderKapi(ui(true));
    rerender(ui(true, false));
    // El drawer sin animación en jsdom sale por su propio camino; el compañero no lo retiene.
    expect(screen.queryByText("Cuerpo")).not.toBeInTheDocument();
    expect(companion()).not.toBeInTheDocument();
  });

  it("reabrir en pleno cierre cancela la salida", () => {
    stubExitCss();
    vi.useFakeTimers();
    const { rerender } = renderKapi(ui(true));
    rerender(ui(false));
    rerender(ui(true));
    expect(companion()).not.toHaveAttribute("data-closing");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(companion()).toBeInTheDocument();
  });
});
