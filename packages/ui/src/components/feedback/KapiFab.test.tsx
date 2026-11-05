import { act, fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFab } from "./KapiFab";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";

describe("KapiFab con panel (DOM)", () => {
  it("click abre el panel junto al botón, con título y foco adentro; Escape cierra y devuelve el foco", async () => {
    const { user } = renderKapi(
      <KapiFab
        label="Simular permisos"
        panelTitle="Simular permisos"
        panel={<input aria-label="Buscar usuario" />}
      />
    );
    const main = screen.getByRole("button", { name: "Simular permisos" });
    expect(main).toHaveAttribute("aria-haspopup", "dialog");
    expect(main).toHaveAttribute("aria-expanded", "false");
    await user.click(main);
    const panel = screen.getByRole("dialog", { name: "Simular permisos" });
    expect(main).toHaveAttribute("aria-expanded", "true");
    expect(within(panel).getByRole("textbox", { name: "Buscar usuario" })).toHaveFocus();
    expect(panel).toHaveClass("kapi-fab-panel--up-end");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(main).toHaveFocus();
  });

  it("panel como función recibe close; la X del título también cierra", async () => {
    const { user } = renderKapi(
      <KapiFab
        label="Herramientas"
        panelTitle="Herramientas"
        panel={({ close }) => (
          <button type="button" onClick={close}>
            Aplicar
          </button>
        )}
      />
    );
    await user.click(screen.getByRole("button", { name: "Herramientas" }));
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Herramientas" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("click afuera cierra salvo con keepOpen", async () => {
    const { user, rerender } = renderKapi(
      <>
        <button type="button">Afuera</button>
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(
      <>
        <button type="button">Afuera</button>
        <KapiFab label="Panel" panel={<p>Contenido</p>} keepOpen />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.getByRole("dialog", { name: "Panel" })).toBeInTheDocument();
  });

  it("open controlado avisa con onOpenChange", async () => {
    const onOpenChange = vi.fn();
    const Harness = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiFab
          label="Panel"
          panel={<p>Contenido</p>}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            onOpenChange(next);
          }}
        />
      );
    };
    const { user } = renderKapi(<Harness />);
    expect(screen.getByRole("dialog", { name: "Panel" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("position tl abre hacia abajo al inicio", async () => {
    const { user } = renderKapi(<KapiFab label="Panel" position="tl" panel={<p>Contenido</p>} />);
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--down-start");
  });

  it("sin panel sigue siendo un botón de acción (comportamiento previo)", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiFab label="Nuevo" onClick={onClick} />);
    const main = screen.getByRole("button", { name: "Nuevo" });
    expect(main).not.toHaveAttribute("aria-haspopup");
    await user.click(main);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sin violaciones de axe con el panel abierto", async () => {
    const { user } = renderKapi(
      <KapiFab label="Panel" panelTitle="Panel" panel={<input aria-label="Buscar" />} />
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("KapiFab arrastrado (pins T14)", () => {
  /** El contenedor flotante se mide con el rect simulado en la posición arrastrada (`left`/`top`). */
  const mockWrapRect = (wrap: HTMLElement) => {
    wrap.getBoundingClientRect = () => {
      const left = parseFloat(wrap.style.left) || window.innerWidth - 80;
      const top = parseFloat(wrap.style.top) || window.innerHeight - 80;
      return {
        left,
        top,
        right: left + 56,
        bottom: top + 56,
        width: 56,
        height: 56,
        x: left,
        y: top,
        toJSON: () => ({})
      };
    };
  };
  const drag = (main: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }) => {
    fireEvent.pointerDown(main, { button: 0, clientX: from.x, clientY: from.y });
    fireEvent.pointerMove(window, { clientX: to.x, clientY: to.y });
    fireEvent.pointerUp(window);
  };

  it("arrastrado al rincón superior izquierdo, el panel abre hacia abajo al inicio", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      renderKapi(<KapiFab label="Panel" draggable panel={<p>Contenido</p>} />);
      const main = screen.getByRole("button", { name: "Panel" });
      const wrap = main.closest<HTMLElement>(".kapi-fab-wrap")!;
      mockWrapRect(wrap);
      const start = { x: window.innerWidth - 50, y: window.innerHeight - 50 };
      drag(main, start, { x: 30 + 50 - 80 + 0, y: 30 + 50 - 80 });
      expect(wrap.style.left).toBe("8px");
      expect(wrap.style.top).toBe("8px");
      act(() => {
        vi.runAllTimers();
      });
      fireEvent.click(main);
      expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--down-start");
    } finally {
      vi.useRealTimers();
    }
  });

  it("arrastrado a la mitad derecha de arriba abre hacia abajo al fin", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      renderKapi(<KapiFab label="Panel" draggable panel={<p>Contenido</p>} />);
      const main = screen.getByRole("button", { name: "Panel" });
      const wrap = main.closest<HTMLElement>(".kapi-fab-wrap")!;
      mockWrapRect(wrap);
      const start = { x: window.innerWidth - 50, y: window.innerHeight - 50 };
      drag(main, start, { x: start.x, y: 100 });
      act(() => {
        vi.runAllTimers();
      });
      fireEvent.click(main);
      expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--down-end");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("KapiFab arrastrado: la ventana cambia con el panel abierto", () => {
  it("si la ventana se achica, el panel vuelve a elegir el lado con más lugar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const height = window.innerHeight;
    try {
      renderKapi(<KapiFab label="Panel" draggable panel={<p>Contenido</p>} />);
      const main = screen.getByRole("button", { name: "Panel" });
      const wrap = main.closest<HTMLElement>(".kapi-fab-wrap")!;
      wrap.getBoundingClientRect = () => {
        const left = parseFloat(wrap.style.left) || window.innerWidth - 80;
        const top = parseFloat(wrap.style.top) || window.innerHeight - 80;
        return {
          left,
          top,
          right: left + 56,
          bottom: top + 56,
          width: 56,
          height: 56,
          x: left,
          y: top,
          toJSON: () => ({})
        };
      };
      fireEvent.pointerDown(main, {
        button: 0,
        clientX: window.innerWidth - 50,
        clientY: window.innerHeight - 50
      });
      fireEvent.pointerMove(window, { clientX: 130, clientY: 330 });
      fireEvent.pointerUp(window);
      act(() => {
        vi.runAllTimers();
      });
      fireEvent.click(main);
      expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--down-start");
      Object.defineProperty(window, "innerHeight", { configurable: true, value: 500 });
      await act(async () => {
        window.dispatchEvent(new Event("resize"));
        vi.advanceTimersByTime(50);
      });
      expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--up-start");
    } finally {
      Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
      vi.useRealTimers();
    }
  });
});

describe("KapiFab y la dirección del texto", () => {
  const wrapOf = (name: string) => screen.getByRole("button", { name }).closest(".kapi-fab-wrap");

  it("LTR sin cambios: el default queda abajo a la derecha y el panel abre hacia arriba al fin", async () => {
    const { user } = renderKapi(<KapiFab label="Panel" panel={<p>Contenido</p>} />);
    expect(wrapOf("Panel")).toHaveClass("kapi-fab-wrap--be", "kapi-fab-wrap--br");
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--up-end");
  });

  it("RTL: el default (bottom-end) pasa a la izquierda y el panel abre hacia ese lado", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </KapiLocaleProvider>
    );
    expect(wrapOf("Panel")).toHaveClass("kapi-fab-wrap--be", "kapi-fab-wrap--bl");
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--up-start");
  });

  it("RTL: un rincón físico conserva su lado (br sigue a la derecha, en un marco LTR)", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiFab label="Nuevo" position="br" actions={[{ label: "Subir archivo" }]} />
      </KapiLocaleProvider>
    );
    const wrap = wrapOf("Nuevo");
    expect(wrap).toHaveClass("kapi-fab-wrap--be", "kapi-fab-wrap--br");
    expect(wrap).toHaveAttribute("dir", "ltr");
    await user.click(screen.getByRole("button", { name: "Nuevo" }));
    // El texto de la acción conserva el RTL.
    expect(screen.getByText("Subir archivo")).toHaveAttribute("dir", "rtl");
  });

  it("LTR y rincón lógico en RTL: el contenedor no lleva dir propio", () => {
    renderKapi(<KapiFab label="Uno" position="br" />);
    expect(wrapOf("Uno")).not.toHaveAttribute("dir");
  });
});
