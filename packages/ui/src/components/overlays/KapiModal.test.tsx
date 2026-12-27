import { fireEvent, screen, waitFor } from "@testing-library/react";
import type { KapiCloseReason } from "../closeReason";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiModal } from "./KapiModal";

const Opener = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <KapiModal
        open={open}
        title="Editar alumno"
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        footer={<button type="button">Guardar</button>}
      >
        <input aria-label="Nombre" data-autofocus />
      </KapiModal>
    </>
  );
};

describe("KapiModal (DOM)", () => {
  it("open={false} no renderiza nada", () => {
    renderKapi(
      <KapiModal open={false} title="Oculto" onClose={() => {}}>
        <p>Contenido</p>
      </KapiModal>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
  });

  it("se puede reabrir: cada apertura vuelve a mostrar el diálogo con el foco adentro", async () => {
    const { user } = renderKapi(<Opener />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(opener);
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toHaveAttribute("open");
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus();
  });

  it("al abrir es un dialog modal nombrado por su título y el foco entra", async () => {
    const { user } = renderKapi(<Opener />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const dialog = screen.getByRole("dialog", { name: "Editar alumno" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus();
  });

  it("Escape cierra y el foco vuelve al botón que lo abrió", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<Opener onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("el botón Cerrar cierra y devuelve el foco", async () => {
    const { user } = renderKapi(<Opener />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("closeOnEscape={false}: Escape no cierra", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiModal open title="Bloqueante" onClose={onClose} closeOnEscape={false}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Bloqueante" })).toHaveAttribute("open");
  });

  it("por defecto muestra la X", () => {
    renderKapi(
      <KapiModal open title="Ficha" onClose={() => {}}>
        <p>Contenido</p>
      </KapiModal>
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
  });

  it("closeButton={false} oculta la X (también sin header)", () => {
    const { rerender } = renderKapi(
      <KapiModal open title="Ficha" closeButton={false} onClose={() => {}}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    rerender(
      <KapiModal open title="Ficha" hideHeader closeButton={false} onClose={() => {}}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
  });

  it("dismissible={false}: ni Escape ni el fondo cierran y no hay X; cierra el botón propio", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiModal
        open
        title="Bloqueante"
        dismissible={false}
        onClose={onClose}
        footer={
          <button type="button" onClick={onClose}>
            Listo
          </button>
        }
      >
        <input aria-label="Nombre" />
      </KapiModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Bloqueante" });
    await user.keyboard("{Escape}");
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute("open");
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Listo" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closeOnEscape explícito gana sobre dismissible={false}", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiModal open title="Mixto" dismissible={false} closeOnEscape onClose={onClose}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Mixto" });
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Chrome: 2º Escape no cancelable con closeOnEscape={false} reabre sin avisar al padre", async () => {
    const onClose = vi.fn();
    renderKapi(
      <KapiModal open title="Bloqueante" closeOnEscape={false} onClose={onClose}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Bloqueante" }) as HTMLDialogElement;
    // Lo que hace Chrome con un 2º Escape sin interacción: `cancel` no cancelable y cierre forzado.
    dialog.dispatchEvent(new Event("cancel", { cancelable: false }));
    dialog.close();
    expect(dialog.open).toBe(false);
    await waitFor(() => expect(dialog.open).toBe(true));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Chrome: 2º Escape no cancelable con Escape habilitado sí pide el cierre", () => {
    const onClose = vi.fn();
    renderKapi(
      <KapiModal open title="Normal" onClose={onClose}>
        <button type="button">Ok</button>
      </KapiModal>
    );
    const dialog = screen.getByRole("dialog", { name: "Normal" }) as HTMLDialogElement;
    dialog.dispatchEvent(new Event("cancel", { cancelable: false }));
    dialog.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dismissible={false} sin ningún control avisa en desarrollo", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderKapi(
      <KapiModal open title="Atrapado" dismissible={false} onClose={() => {}}>
        <p>Sin salida</p>
      </KapiModal>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("KapiModal"));
    warn.mockRestore();
  });

  it("aria-label y aria-labelledby nativos nombran al diálogo", () => {
    const { rerender } = renderKapi(
      <KapiModal open title="Ficha" aria-label="Ficha del alumno" onClose={() => {}}>
        <p>Contenido</p>
      </KapiModal>
    );
    expect(screen.getByRole("dialog", { name: "Ficha del alumno" })).toBeInTheDocument();
    rerender(
      <KapiModal open hideHeader aria-labelledby="propio" onClose={() => {}}>
        <h2 id="propio">Encabezado propio</h2>
      </KapiModal>
    );
    expect(screen.getByRole("dialog", { name: "Encabezado propio" })).toBeInTheDocument();
  });

  it("hideHeader usa aria-label con el título", () => {
    renderKapi(
      <KapiModal open title="Vista previa" hideHeader onClose={() => {}}>
        <p>Contenido</p>
      </KapiModal>
    );
    expect(screen.getByRole("dialog", { name: "Vista previa" })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user } = renderKapi(<Opener />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("KapiModal: por qué se cerró", () => {
  const abrir = (onClose: (r: KapiCloseReason) => void) =>
    renderKapi(
      <KapiModal open onClose={onClose} title="Editar">
        contenido
      </KapiModal>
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
    // Son DOS botones X en ramas distintas: el del encabezado y el flotante de `hideHeader`. La
    // prueba de mutación lo destapó: cambiando la razón de uno, el test del otro seguía en verde.
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiModal open onClose={onClose} hideHeader closeButton>
        contenido
      </KapiModal>
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(onClose).toHaveBeenCalledWith("close-button");
  });

  it("el fondo dice `backdrop`", async () => {
    const onClose = vi.fn();
    const { container } = abrir(onClose);
    const dialog = container.querySelector("dialog")!;
    // El clic del fondo se detecta sobre el `<dialog>` mismo, fuera de la tarjeta.
    dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onClose).toHaveBeenCalledWith("backdrop");
  });

  it("el segundo clic de un doble clic, el que cae en el fondo, no lo cierra", () => {
    const onClose = vi.fn();
    const dialog = abrir(onClose).container.querySelector("dialog")!;
    const press = (detail: number) => {
      dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, detail }));
      dialog.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
    };
    press(2);
    expect(onClose).not.toHaveBeenCalled();
    press(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("un handler sin parámetros sigue siendo válido y sigue funcionando", async () => {
    // La razón es aditiva: `() => void` es asignable a `(reason) => void`, así que nada de lo que
    // ya estaba escrito cambia.
    let cerrado = false;
    const { user } = renderKapi(
      <KapiModal
        open
        onClose={() => {
          cerrado = true;
        }}
        title="Editar"
      >
        contenido
      </KapiModal>
    );
    await user.keyboard("{Escape}");
    expect(cerrado).toBe(true);
  });
});
