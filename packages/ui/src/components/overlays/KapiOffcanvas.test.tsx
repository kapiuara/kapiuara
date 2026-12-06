import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiCloseReason } from "../closeReason";
import { KapiOffcanvas } from "./KapiOffcanvas";

const Opener = ({
  onClose,
  onExited,
  closeButton
}: {
  onClose?: (reason: KapiCloseReason) => void;
  onExited?: () => void;
  closeButton?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Filtros
      </button>
      <KapiOffcanvas
        open={open}
        title="Filtros avanzados"
        onClose={(reason) => {
          onClose?.(reason);
          setOpen(false);
        }}
        onExited={onExited}
        {...(closeButton === undefined ? {} : { closeButton })}
      >
        <input aria-label="Desde" />
      </KapiOffcanvas>
    </>
  );
};

describe("KapiOffcanvas (DOM)", () => {
  it("cerrado no monta nada; al abrir es un dialog modal nombrado y el foco entra", async () => {
    const { user } = renderKapi(<Opener />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const dialog = screen.getByRole("dialog", { name: "Filtros avanzados" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it("Escape pide cierre, se desmonta tras la salida y el foco vuelve al disparador", async () => {
    const onClose = vi.fn();
    const onExited = vi.fn();
    const { user } = renderKapi(<Opener onClose={onClose} onExited={onExited} />);
    const opener = screen.getByRole("button", { name: "Filtros" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    // Sin transiciones en jsdom la salida termina enseguida (maxTransitionMs = 0).
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onExited).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
  });

  it("el botón Cerrar también cierra", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Opener onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("dismissible={false}: sin X, Escape y fondo no cierran; cierra el botón propio", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiOffcanvas
        open
        title="Alta"
        dismissible={false}
        onClose={onClose}
        footer={
          <button type="button" onClick={onClose}>
            Listo
          </button>
        }
      >
        <input aria-label="Nombre" />
      </KapiOffcanvas>
    );
    const dialog = screen.getByRole("dialog", { name: "Alta" });
    await user.keyboard("{Escape}");
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Listo" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closeButton={false} oculta sólo la X; Escape sigue cerrando", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Opener onClose={onClose} closeButton={false} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cada camino de cierre reporta su razón", async () => {
    // Siete de los doce overlays no tenían NINGUNA aserción sobre la razón: el tipo la prometía y
    // nada verificaba cuál llegaba. Así pasaron en verde tres que reportaban la equivocada.
    const onClose = vi.fn();
    const { user } = renderKapi(<Opener onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenLastCalledWith("close-button");

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenLastCalledWith("escape");

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    const dialog = document.querySelector("dialog")!;
    dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onClose).toHaveBeenLastCalledWith("backdrop");
  });

  it.each([
    [undefined, null],
    ["md", null],
    ["sm", "sm"],
    [false, "never"]
  ] as const)("fullWidthBelow=%s escribe data-full-width=%s en el <dialog>", (fullWidthBelow, attr) => {
    renderKapi(
      <KapiOffcanvas
        open
        title="Menú"
        onClose={() => {}}
        width="80%"
        {...(fullWidthBelow === undefined ? {} : { fullWidthBelow })}
      >
        x
      </KapiOffcanvas>
    );
    const dialog = screen.getByRole("dialog", { name: "Menú" });
    if (attr === null) expect(dialog).not.toHaveAttribute("data-full-width");
    else expect(dialog).toHaveAttribute("data-full-width", attr);
    expect(dialog.style.getPropertyValue("--kapi-offc-width")).toBe("80%");
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user } = renderKapi(<Opener />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("KapiOffcanvas sheetBelow", () => {
  const conPantalla = (angosta: boolean) =>
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: angosta && query.includes("max-width: 480px"),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {}
        }) as unknown as MediaQueryList
    );

  it("en una pantalla angosta se abre desde abajo con 85 % de alto", () => {
    const spy = conPantalla(true);
    renderKapi(
      <KapiOffcanvas open onClose={() => {}} title="Filtros" sheetBelow="sm" width={420}>
        x
      </KapiOffcanvas>
    );
    const dialog = document.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).toHaveAttribute("data-side", "bottom");
    expect(dialog.style.getPropertyValue("--kapi-offc-height")).toBe("85%");
    spy.mockRestore();
  });

  it("en una ancha, o sin sheetBelow, desde su borde de siempre", () => {
    const spy = conPantalla(false);
    renderKapi(
      <KapiOffcanvas open onClose={() => {}} title="Filtros" sheetBelow="sm">
        x
      </KapiOffcanvas>
    );
    expect(document.querySelector("dialog")).not.toHaveAttribute("data-side");
    spy.mockRestore();
  });
});
