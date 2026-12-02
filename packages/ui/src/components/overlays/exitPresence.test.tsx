/*
 * Salida animada de los overlays (KapiModal, KapiConfirm, KapiSplitModal, KapiPopover,
 * KapiAccountMenu) con `useExitPresence`.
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
import { renderKapi } from "../../test/renderKapi";
import { KapiAccountMenu } from "../layout/KapiAccountMenu";
import { KapiConfirm } from "./KapiConfirm";
import { KapiModal } from "./KapiModal";
import { KapiPopover } from "./KapiPopover";
import { KapiSplitModal } from "./KapiSplitModal";
import { KapiOffcanvas } from "./KapiOffcanvas";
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
      <KapiPopover open={open} anchorRef={anchorRef} onClose={() => {}} aria-label="Panel">
        <input aria-label="Buscar" />
      </KapiPopover>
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
    name: "KapiModal",
    render: (open) => (
      <KapiModal open={open} title="Editar" onClose={() => {}}>
        <p>Contenido</p>
      </KapiModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("Contenido")
  },
  {
    name: "KapiConfirm",
    render: (open) => <KapiConfirm open={open} title="¿Borrar?" onConfirm={() => {}} onClose={() => {}} />,
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("¿Borrar?")
  },
  {
    name: "KapiSplitModal",
    render: (open) => (
      <KapiSplitModal open={open} title="Detalle" onClose={() => {}}>
        <p>Contenido</p>
      </KapiSplitModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    marker: () => screen.queryByText("Contenido")
  },
  {
    name: "KapiPopover",
    render: (open) => <PopoverCase open={open} />,
    query: () => screen.getByRole("dialog", { name: "Panel", hidden: true }),
    marker: () => screen.queryByLabelText("Buscar")
  },
  {
    name: "KapiAccountMenu",
    render: (open) => <KapiAccountMenu open={open} onClose={() => {}} user={USER} />,
    query: () => screen.getByRole("menu", { hidden: true }),
    marker: () => screen.queryByText("Ana Pérez"),
    withTheme: true
  }
];

describe.each(CASES)("salida animada de $name", (c) => {
  const setup = () => {
    stubExitCss();
    const utils = renderKapi(c.render(true), { withTheme: c.withTheme ?? false });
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
    document.querySelector(".kapi")?.setAttribute("data-motion", "reduced");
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

describe("KapiModal saliendo", () => {
  it("no vuelve a avisar al padre: X y fondo son no-ops durante la salida", () => {
    stubExitCss();
    const onClose = vi.fn();
    const ui = (open: boolean) => (
      <KapiModal open={open} title="Editar" onClose={onClose}>
        <p>Contenido</p>
      </KapiModal>
    );
    const { rerender } = renderKapi(ui(true));
    rerender(ui(false));
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(screen.getByRole("button", { name: "Cerrar", hidden: true }));
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
  });
});

/*
 * El padre suele limpiar lo que mostraba al cerrar (`{item && …}`, `title={item?.nombre}`). El overlay
 * sigue montado mientras anima la salida, así que si dibujara las props de ahora se vaciaría en
 * pleno fade. Mientras sale, dibuja lo último que mostró abierto.
 */
type Item = { nombre: string } | null;

const PopoverFrozen = ({ open, item }: { open: boolean; item: Item }) => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} type="button">
        Ancla
      </button>
      <KapiPopover open={open} anchorRef={anchorRef} onClose={() => {}} aria-label="Panel">
        {item && <p>Cuerpo de {item.nombre}</p>}
      </KapiPopover>
    </>
  );
};

type FrozenCase = {
  name: string;
  render: (open: boolean, item: Item) => React.ReactElement;
  query: () => HTMLElement;
  /** Textos que dependen de `item`: título, cuerpo, pie. */
  texts: (nombre: string) => string[];
};

const FROZEN: FrozenCase[] = [
  {
    name: "KapiModal",
    render: (open, item) => (
      <KapiModal
        open={open}
        title={item?.nombre}
        footer={item && <span>Pie de {item.nombre}</span>}
        onClose={() => {}}
      >
        {item && <p>Cuerpo de {item.nombre}</p>}
      </KapiModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    texts: (n) => [n, `Cuerpo de ${n}`, `Pie de ${n}`]
  },
  {
    name: "KapiConfirm",
    render: (open, item) => (
      <KapiConfirm
        open={open}
        title={item ? `¿Borrar ${item.nombre}?` : ""}
        onConfirm={() => {}}
        onClose={() => {}}
      />
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    texts: (n) => [`¿Borrar ${n}?`]
  },
  {
    name: "KapiSplitModal",
    render: (open, item) => (
      <KapiSplitModal open={open} title={item?.nombre} onClose={() => {}}>
        {item && <p>Cuerpo de {item.nombre}</p>}
      </KapiSplitModal>
    ),
    query: () => screen.getByRole("dialog", { hidden: true }),
    texts: (n) => [n, `Cuerpo de ${n}`]
  },
  {
    name: "KapiPopover",
    render: (open, item) => <PopoverFrozen open={open} item={item} />,
    query: () => screen.getByRole("dialog", { name: "Panel", hidden: true }),
    texts: (n) => [`Cuerpo de ${n}`]
  }
];

describe.each(FROZEN)("$name saliendo conserva el contenido", (c) => {
  it("si el padre limpia el contenido al cerrar, la salida sigue mostrando el último", () => {
    stubExitCss();
    const { rerender } = renderKapi(c.render(true, { nombre: "Ana" }));
    rerender(c.render(false, null));
    expect(c.query()).toHaveAttribute("data-closing");
    for (const t of c.texts("Ana")) expect(screen.getByText(t)).toBeInTheDocument();
  });

  it("abierto sigue dibujando las props de ahora (y reabrir toma las nuevas)", () => {
    stubExitCss();
    const { rerender } = renderKapi(c.render(true, { nombre: "Ana" }));
    rerender(c.render(true, { nombre: "Beto" }));
    for (const t of c.texts("Beto")) expect(screen.getByText(t)).toBeInTheDocument();
    rerender(c.render(false, null));
    rerender(c.render(true, { nombre: "Carla" }));
    expect(c.query()).not.toHaveAttribute("data-closing");
    for (const t of c.texts("Carla")) expect(screen.getByText(t)).toBeInTheDocument();
  });
});

describe("KapiOffcanvas saliendo conserva el contenido", () => {
  /** Simula la transición de salida del panel: sin ella el offcanvas se desmonta en el acto. */
  const stubTransition = () =>
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element, pseudo?: string | null) => {
      const real = realGetComputedStyle(el, pseudo);
      const exit: Record<string, string> = { transitionDuration: "0.15s", transitionDelay: "0s" };
      return new Proxy(real, {
        get: (t, k) => {
          if (typeof k === "string" && k in exit) return exit[k];
          const v: unknown = Reflect.get(t, k, t);
          return typeof v === "function" ? v.bind(t) : v;
        }
      });
    });

  const ui = (open: boolean, item: Item) => (
    <KapiOffcanvas
      open={open}
      title={item?.nombre}
      footer={item && <span>Pie de {item.nombre}</span>}
      onClose={() => {}}
    >
      {item && <p>Cuerpo de {item.nombre}</p>}
    </KapiOffcanvas>
  );

  it("si el padre limpia el contenido al cerrar, la salida sigue mostrando el último", () => {
    stubTransition();
    const { rerender } = renderKapi(ui(true, { nombre: "Ana" }));
    rerender(ui(false, null));
    expect(screen.getByText("Cuerpo de Ana")).toBeInTheDocument();
    expect(screen.getByText("Pie de Ana")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });
});
