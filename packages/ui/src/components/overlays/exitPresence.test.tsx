/*
 * Salida animada de los overlays (KapiuaraModal, KapiuaraConfirm, KapiuaraSplitModal, KapiuaraPopover,
 * KapiuaraAccountMenu) con `useExitPresence`.
 *
 * jsdom no aplica CSS ni corre animaciones, y `animationend` no se dispara solo. Por eso:
 *  - `stubExitCss` hace de la hoja de estilos: devuelve una duración de animación para el
 *    elemento con `data-closing`, que es lo que el CSS real define.
 *  - los `animationend` se disparan a mano.
 * Estos tests prueban la máquina de estados (montado → saliendo → desmontado), el origen del
 * evento, el timer de respaldo y el atajo de reduced-motion. NO prueban que la animación se vea
 * ni que el CSS de salida exista: eso es solo regresión visual / revisión manual.
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraAccountMenu } from "../layout/KapiuaraAccountMenu";
import { KapiuaraConfirm } from "./KapiuaraConfirm";
import { KapiuaraModal } from "./KapiuaraModal";
import { KapiuaraPopover } from "./KapiuaraPopover";
import { KapiuaraSplitModal } from "./KapiuaraSplitModal";
import { EXIT_SAFETY_MARGIN_MS } from "./exitPresenceLogic";

const realGetComputedStyle = window.getComputedStyle.bind(window);

/** Simula el CSS de salida: 150ms de animación en todo elemento que tenga `data-closing`. */
const stubExitCss = () =>
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
    const real = realGetComputedStyle(el, pseudo);
    if (!el.hasAttribute("data-closing")) return real;
    const exit: Record<string, string> = {
      animationDuration: "0.15s",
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

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

const PopoverCase = ({ open }: { open: boolean }) => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} type="button">
        Ancla
      </button>
      <KapiuaraPopover open={open} anchorRef={anchorRef} onClose={() => {}} aria-label="Panel">
        <input aria-label="Buscar" />
      </KapiuaraPopover>
    </>
  );
};

type Case = {
  name: string;
  render: (open: boolean) => React.ReactElement;
  /** Elemento que anima la salida (el que lleva `data-closing`). */
  query: () => HTMLElement;
  /** Algo que solo existe mientras está montado. */
  marker: () => HTMLElement | null;
  withTheme?: boolean;
};

const CASES: Case[] = [
  {
    name: "KapiuaraModal",
    render: (open) => (
      <KapiuaraModal open={open} title="Editar" onClose={() => {}}>
        <p>Contenido</p>
      </KapiuaraModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("Contenido")
  },
  {
    name: "KapiuaraConfirm",
    render: (open) => (
      <KapiuaraConfirm open={open} title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("¿Borrar?")
  },
  {
    name: "KapiuaraSplitModal",
    render: (open) => (
      <KapiuaraSplitModal open={open} title="Detalle" onClose={() => {}}>
        <p>Contenido</p>
      </KapiuaraSplitModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("Contenido")
  },
  {
    name: "KapiuaraPopover",
    render: (open) => <PopoverCase open={open} />,
    query: () => screen.getByRole("dialog", { name: "Panel", hidden: true }),
    marker: () => screen.queryByLabelText("Buscar")
  },
  {
    name: "KapiuaraAccountMenu",
    render: (open) => <KapiuaraAccountMenu open={open} onClose={() => {}} user={USER} />,
    query: () => screen.getByRole("menu", { hidden: true }),
    marker: () => screen.queryByText("Ana Pérez"),
    withTheme: true
  }
];

describe.each(CASES)("salida animada de $name", (c) => {
  const setup = () => {
    stubExitCss();
    const utils = renderKapiuara(c.render(true), { withTheme: c.withTheme ?? false });
    expect(c.marker()).toBeInTheDocument();
    return utils;
  };

  it("sigue montado con data-closing hasta el animationend del propio elemento", () => {
    const { rerender } = setup();
    rerender(c.render(false));
    const el = c.query();
    expect(el).toHaveAttribute("data-closing");
    expect(c.marker()).toBeInTheDocument();
    fireEvent.animationEnd(el);
    expect(c.marker()).not.toBeInTheDocument();
  });

  it("el animationend de un hijo (burbujea) no completa la salida", () => {
    const { rerender } = setup();
    rerender(c.render(false));
    fireEvent.animationEnd(c.marker()!);
    expect(c.marker()).toBeInTheDocument();
  });

  it("si el animationend nunca llega, el timer de respaldo lo desmonta", () => {
    vi.useFakeTimers();
    const { rerender } = setup();
    rerender(c.render(false));
    act(() => {
      vi.advanceTimersByTime(150 + EXIT_SAFETY_MARGIN_MS - 1);
    });
    expect(c.marker()).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(c.marker()).not.toBeInTheDocument();
  });

  it("con data-motion=reduced se desmonta en el acto (no depende de ningún evento)", () => {
    const { rerender } = setup();
    document.querySelector(".kapiuara")?.setAttribute("data-motion", "reduced");
    rerender(c.render(false));
    expect(c.marker()).not.toBeInTheDocument();
  });

  it("reabrir en pleno cierre cancela la salida y no se desmonta después", () => {
    vi.useFakeTimers();
    const { rerender } = setup();
    rerender(c.render(false));
    rerender(c.render(true));
    expect(c.query()).not.toHaveAttribute("data-closing");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(c.marker()).toBeInTheDocument();
  });
});

describe("KapiuaraModal saliendo", () => {
  it("no vuelve a avisar al padre: X y fondo son no-ops durante la salida", () => {
    stubExitCss();
    const onClose = vi.fn();
    const ui = (open: boolean) => (
      <KapiuaraModal open={open} title="Editar" onClose={onClose}>
        <p>Contenido</p>
      </KapiuaraModal>
    );
    const { rerender } = renderKapiuara(ui(true));
    rerender(ui(false));
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar", hidden: true }));
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
  });
});
