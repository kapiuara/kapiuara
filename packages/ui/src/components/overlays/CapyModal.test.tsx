import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyModal } from "./CapyModal";

const Opener = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      {open && (
        <CapyModal
          title="Editar alumno"
          onClose={() => {
            onClose?.();
            setOpen(false);
          }}
          footer={<button type="button">Guardar</button>}
        >
          <input aria-label="Nombre" data-autofocus />
        </CapyModal>
      )}
    </>
  );
};

describe("CapyModal (DOM)", () => {
  it("al abrir es un dialog modal nombrado por su título y el foco entra", async () => {
    const { user } = renderSuave(<Opener />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const dialog = screen.getByRole("dialog", { name: "Editar alumno" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus();
  });

  it("Escape cierra y el foco vuelve al botón que lo abrió", async () => {
    const onClose = vi.fn();
    const { user } = renderSuave(<Opener onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("el botón Cerrar cierra y devuelve el foco", async () => {
    const { user } = renderSuave(<Opener />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("closeOnEscape={false}: Escape no cierra", async () => {
    const onClose = vi.fn();
    const { user } = renderSuave(
      <CapyModal title="Bloqueante" onClose={onClose} closeOnEscape={false}>
        <button type="button">Ok</button>
      </CapyModal>
    );
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Bloqueante" })).toHaveAttribute("open");
  });

  it("hideHeader usa aria-label con el título", () => {
    renderSuave(
      <CapyModal title="Vista previa" hideHeader onClose={() => {}}>
        <p>Contenido</p>
      </CapyModal>
    );
    expect(screen.getByRole("dialog", { name: "Vista previa" })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user } = renderSuave(<Opener />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
