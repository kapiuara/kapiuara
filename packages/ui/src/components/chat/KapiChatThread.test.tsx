import { fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { DEFAULT_CHAT_THREAD_LABELS, KapiChatThread } from "./KapiChatThread";

const scroller = () => screen.getByTestId("t").querySelector<HTMLElement>(".kapi-chatthread__scroll")!;

/**
 * SIMULACIÓN DE LAYOUT: jsdom no calcula layout, así que `scrollHeight`/`clientHeight` son 0 y el hilo
 * siempre queda "al fondo" (`edges.end === false`). Para probar el caso despegado se definen las métricas
 * del nodo a mano. No prueba el layout real (eso lo cubre el navegador), sólo cómo reacciona el componente.
 */
const simulateLayout = (
  el: HTMLElement,
  m: { scrollTop: number; scrollHeight: number; clientHeight: number }
) => {
  for (const [key, value] of Object.entries(m)) {
    Object.defineProperty(el, key, { configurable: true, writable: true, value });
  }
};
const DETACHED = { scrollTop: 0, scrollHeight: 1000, clientHeight: 200 };
const AT_BOTTOM = { scrollTop: 800, scrollHeight: 1000, clientHeight: 200 };

const thread = (props: Partial<Parameters<typeof KapiChatThread>[0]> = {}): ReactElement => (
  <KapiChatThread data-testid="t" {...props}>
    <span>Hola</span>
  </KapiChatThread>
);

// jsdom tampoco implementa `Element.scrollTo`: se instala un espía (y se saca al terminar).
const scrollTo = vi.fn();
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    writable: true,
    value: scrollTo
  });
});
afterEach(() => {
  scrollTo.mockClear();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  setMediaMatches(() => false);
});

describe("KapiChatThread (DOM)", () => {
  it("dibuja los hijos dentro de una zona que scrollea y es enfocable", () => {
    renderKapi(thread());
    expect(screen.getByText("Hola").closest(".kapi-chatthread__content")).not.toBeNull();
    expect(scroller()).toHaveAttribute("tabindex", "0");
    expect(screen.getByTestId("t")).toHaveClass("kapi-chatthread");
  });

  it("la píldora no aparece con unseen = 0, ni siquiera despegado del fondo", () => {
    const { rerender } = renderKapi(thread());
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ unseen: 0 }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("la píldora no aparece al fondo aunque haya mensajes nuevos", () => {
    renderKapi(thread({ unseen: 4 }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("despegado del fondo y con unseen > 0 dibuja la píldora y su nombre combina texto y número", () => {
    const { rerender } = renderKapi(thread());
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ unseen: 3 }));
    const pill = screen.getByRole("button", { name: /Mensajes nuevos: 3/ });
    expect(pill).toHaveAttribute("type", "button");
    expect(pill).toHaveTextContent("Mensajes nuevos");
    expect(pill.querySelector(".kapi-navbadge")).toHaveTextContent("3");
  });

  it("clic en la píldora baja al fondo, suave", async () => {
    const { rerender, user } = renderKapi(thread());
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ unseen: 3 }));
    scrollTo.mockClear();
    await user.click(screen.getByRole("button"));
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: "smooth" });
  });

  it("con movimiento reducido el scroll al fondo no anima", async () => {
    setMediaMatches((q) => q.includes("prefers-reduced-motion"));
    const { rerender, user } = renderKapi(thread());
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ unseen: 3 }));
    scrollTo.mockClear();
    await user.click(screen.getByRole("button"));
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: "auto" });
  });

  it("al montar empieza en el fondo, sin animar", () => {
    renderKapi(thread());
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
  });

  it("cambiar followKey baja al fondo; re-renderizar con la misma clave no", () => {
    const { rerender } = renderKapi(thread({ followKey: 1 }));
    scrollTo.mockClear();
    rerender(thread({ followKey: 1 }));
    expect(scrollTo).not.toHaveBeenCalled();
    rerender(thread({ followKey: 2 }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("followKey baja aunque el usuario esté arriba leyendo", () => {
    const { rerender } = renderKapi(thread({ followKey: "a" }));
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ followKey: "a" }));
    scrollTo.mockClear();
    rerender(thread({ followKey: "b" }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  describe("seguir al fondo cuando se achica la zona visible (teclado del celular, panel)", () => {
    const watched: { cb: ResizeObserverCallback; targets: Element[] }[] = [];
    beforeEach(() => {
      watched.length = 0;
      vi.stubGlobal(
        "ResizeObserver",
        class {
          entry: { cb: ResizeObserverCallback; targets: Element[] };
          constructor(cb: ResizeObserverCallback) {
            this.entry = { cb, targets: [] };
            watched.push(this.entry);
          }
          observe(el: Element) {
            this.entry.targets.push(el);
          }
          unobserve() {}
          disconnect() {}
        }
      );
    });
    afterEach(() => vi.unstubAllGlobals());
    const resizeViewport = () =>
      watched.filter((w) => w.targets.includes(scroller())).forEach((w) => w.cb([], {} as ResizeObserver));

    it("si estaba al fondo, vuelve al fondo sin animar", () => {
      renderKapi(thread());
      expect(watched.some((w) => w.targets.includes(scroller()))).toBe(true);
      scrollTo.mockClear();
      resizeViewport();
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
    });

    it("si subió a leer, no le mueve el scroll", () => {
      const { rerender } = renderKapi(thread());
      simulateLayout(scroller(), DETACHED);
      fireEvent.scroll(scroller());
      rerender(thread());
      scrollTo.mockClear();
      resizeViewport();
      expect(scrollTo).not.toHaveBeenCalled();
    });
  });

  describe("seguir al fondo cuando crece el contenido", () => {
    const observers: { cb: ResizeObserverCallback; targets: Element[] }[] = [];
    beforeEach(() => {
      observers.length = 0;
      vi.stubGlobal(
        "ResizeObserver",
        class {
          entry: { cb: ResizeObserverCallback; targets: Element[] };
          constructor(cb: ResizeObserverCallback) {
            this.entry = { cb, targets: [] };
            observers.push(this.entry);
          }
          observe(el: Element) {
            this.entry.targets.push(el);
          }
          unobserve() {}
          disconnect() {}
        }
      );
    });
    afterEach(() => vi.unstubAllGlobals());
    // Solo el observador del contenido: el de la zona visible se prueba aparte.
    const grow = () =>
      observers
        .filter((o) => o.targets.some((t) => t.classList.contains("kapi-chatthread__content")))
        .forEach((o) => o.cb([], {} as ResizeObserver));

    it("si estaba al fondo, baja", () => {
      renderKapi(thread());
      scrollTo.mockClear();
      grow();
      expect(scrollTo).toHaveBeenCalledTimes(1);
    });

    it("si subió a leer, no le mueve el scroll", () => {
      const { rerender } = renderKapi(thread());
      simulateLayout(scroller(), DETACHED);
      fireEvent.scroll(scroller());
      rerender(thread());
      scrollTo.mockClear();
      grow();
      expect(scrollTo).not.toHaveBeenCalled();
    });
  });

  it("onAtBottomChange avisa sólo cuando el valor cambia", () => {
    const onAtBottomChange = vi.fn();
    const { rerender } = renderKapi(thread({ onAtBottomChange }));
    expect(onAtBottomChange).not.toHaveBeenCalled();

    simulateLayout(scroller(), DETACHED);
    rerender(thread({ onAtBottomChange }));
    expect(onAtBottomChange).toHaveBeenCalledTimes(1);
    expect(onAtBottomChange).toHaveBeenLastCalledWith(false);

    // Otro render con el mismo estado: no vuelve a avisar.
    rerender(thread({ onAtBottomChange, unseen: 2 }));
    rerender(thread({ onAtBottomChange, unseen: 3 }));
    expect(onAtBottomChange).toHaveBeenCalledTimes(1);

    simulateLayout(scroller(), AT_BOTTOM);
    rerender(thread({ onAtBottomChange }));
    expect(onAtBottomChange).toHaveBeenCalledTimes(2);
    expect(onAtBottomChange).toHaveBeenLastCalledWith(true);
  });

  it("labels por prop y por provider", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider locale="en" labels={{ chatThread: { unseen: "New messages" } }}>
        {thread({ labels: { toBottom: "Jump to latest" } })}
      </KapiLocaleProvider>
    );
    simulateLayout(scroller(), DETACHED);
    rerender(
      <KapiLocaleProvider locale="en" labels={{ chatThread: { unseen: "New messages" } }}>
        {thread({ labels: { toBottom: "Jump to latest" }, unseen: 2 })}
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "New messages: 2. Jump to latest" })).toBeInTheDocument();
    expect(DEFAULT_CHAT_THREAD_LABELS.unseen).toBe("Mensajes nuevos");
  });

  it("passthrough: className, style, id y atributos al contenedor; ref a la zona que scrollea", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(thread({ ref, className: "extra", id: "th", style: { height: 120 } }));
    expect(screen.getByTestId("t")).toHaveClass("kapi-chatthread", "extra");
    expect(screen.getByTestId("t")).toHaveAttribute("id", "th");
    expect(screen.getByTestId("t")).toHaveStyle({ height: "120px" });
    expect(ref.current).toBe(scroller());
  });

  it("axe, con la píldora visible", async () => {
    const { container, rerender } = renderKapi(thread());
    simulateLayout(scroller(), DETACHED);
    rerender(thread({ unseen: 2 }));
    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
