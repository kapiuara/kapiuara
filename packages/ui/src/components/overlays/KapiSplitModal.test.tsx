import { fireEvent, screen } from "@testing-library/react";
import type { KapiCloseReason } from "../closeReason";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSplitModal } from "./KapiSplitModal";

const Harness = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  const [asideOpen, setAsideOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ver factura
      </button>
      <KapiSplitModal
        open={open}
        title="Factura 0001"
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        footer={
          <button type="button" onClick={() => setAsideOpen((o) => !o)}>
            Desglose
          </button>
        }
        aside={{
          open: asideOpen,
          title: "Desglose",
          onClose: () => setAsideOpen(false),
          children: <p>Ítems</p>
        }}
      >
        <input aria-label="Monto" data-autofocus />
      </KapiSplitModal>
    </>
  );
};

describe("KapiSplitModal (DOM)", () => {
  it("open={false} no renderiza nada", () => {
    renderKapi(
      <KapiSplitModal open={false} title="Oculto" onClose={() => {}}>
        <p>Contenido</p>
      </KapiSplitModal>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
  });

  it("sin aside abierto es un modal nombrado por el título con el foco adentro", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Ver factura" }));
    const dialog = screen.getByRole("dialog", { name: "Factura 0001" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("textbox", { name: "Monto" })).toHaveFocus();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("abrir el aside conserva el estado del contenido principal; su X lo cierra solo a él", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Ver factura" }));
    await user.type(screen.getByRole("textbox", { name: "Monto" }), "1500");
    await user.click(screen.getByRole("button", { name: "Desglose" }));
    expect(screen.getByRole("complementary", { name: "Desglose" })).toHaveTextContent("Ítems");
    expect(screen.getByRole("textbox", { name: "Monto" })).toHaveValue("1500");
    await user.click(screen.getByRole("button", { name: "Cerrar panel" }));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Factura 0001" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Monto" })).toHaveValue("1500");
  });

  it("Escape, la X y el fondo piden cierre; el foco vuelve al disparador", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Ver factura" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    await user.click(opener);
    const dialog = screen.getByRole("dialog");
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closeOnEscape/closeOnBackdrop en false no piden cierre", async () => {
    const onClose = vi.fn();
    renderKapi(
      <KapiSplitModal open title="Fija" onClose={onClose} closeOnEscape={false} closeOnBackdrop={false}>
        <button type="button">Ok</button>
      </KapiSplitModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Fija" });
    fireEvent.keyDown(screen.getByRole("button", { name: "Ok" }), { key: "Escape" });
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("dismissible={false}: sin X principal, Escape y fondo no cierran", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiSplitModal
        open
        title="Fija"
        dismissible={false}
        onClose={onClose}
        footer={<button type="button">Ok</button>}
      >
        <p>Cuerpo</p>
      </KapiSplitModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Fija" });
    await user.keyboard("{Escape}");
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
  });

  it("closeButton={false} no toca la X del panel lateral", () => {
    renderKapi(
      <KapiSplitModal
        open
        title="Factura"
        closeButton={false}
        onClose={() => {}}
        aside={{ open: true, title: "Desglose", children: <p>Ítems</p>, onClose: () => {} }}
      >
        <p>Cuerpo</p>
      </KapiSplitModal>
    );
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar panel" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (con y sin aside)", async () => {
    const { user, container } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Ver factura" }));
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Desglose" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSplitModal: por qué se cerró", () => {
  // Se cableó junto con KapiModal porque comparte el tipo de `onClose`, pero quedó sin tests: una
  // lente de la revisión lo marcó. Cablear sin probar deja la razón libre de mentir.
  const abrir = (onClose: (r: KapiCloseReason) => void) =>
    renderKapi(
      <KapiSplitModal open onClose={onClose} title="Editar" aside={{ open: true, children: "lateral" }}>
        contenido
      </KapiSplitModal>
    );

  it("Escape dice `escape`", async () => {
    const onClose = vi.fn();
    const { user } = abrir(onClose);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledWith("escape");
  });

  it("la X dice `close-button`", async () => {
    const onClose = vi.fn();
    const { user } = abrir(onClose);
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(onClose).toHaveBeenCalledWith("close-button");
  });

  it("la X flotante (sin encabezado) también dice `close-button`", async () => {
    // Mismo hueco que tenía KapiModal: dos X en ramas distintas, y el test cubría una sola.
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiSplitModal
        open
        onClose={onClose}
        hideHeader
        closeButton
        aside={{ open: true, children: "lateral" }}
      >
        contenido
      </KapiSplitModal>
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(onClose).toHaveBeenCalledWith("close-button");
  });

  it("el fondo dice `backdrop`", () => {
    const onClose = vi.fn();
    const { container } = abrir(onClose);
    const dialog = container.querySelector("dialog")!;
    dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onClose).toHaveBeenCalledWith("backdrop");
  });
});
