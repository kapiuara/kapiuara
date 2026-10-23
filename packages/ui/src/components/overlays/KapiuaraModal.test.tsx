import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { KapiuaraModal } from "./KapiuaraModal";

const Opener = ({ onClose }: { onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <KapiuaraModal
        open={open}
        title="Editar alumno"
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        footer={<button type="button">Guardar</button>}
      >
        <input aria-label="Nombre" data-autofocus />
      </KapiuaraModal>
    </>
  );
};

describe("KapiuaraModal (DOM)", () => {
  it("open={false} no renderiza nada", () => {
    renderSuave(
      <KapiuaraModal open={false} title="Oculto" onClose={() => {}}>
        <p>Contenido</p>
      </KapiuaraModal>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
  });

  it("se puede reabrir: cada apertura vuelve a mostrar el diálogo con el foco adentro", async () => {
    const { user } = renderSuave(<Opener />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(opener);
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toHaveAttribute("open");
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus();
  });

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
      <KapiuaraModal open title="Bloqueante" onClose={onClose} closeOnEscape={false}>
        <button type="button">Ok</button>
      </KapiuaraModal>
    );
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Bloqueante" })).toHaveAttribute("open");
  });

  it("aria-label y aria-labelledby nativos nombran al diálogo", () => {
    const { rerender } = renderSuave(
      <KapiuaraModal open title="Ficha" aria-label="Ficha del alumno" onClose={() => {}}>
        <p>Contenido</p>
      </KapiuaraModal>
    );
    expect(screen.getByRole("dialog", { name: "Ficha del alumno" })).toBeInTheDocument();
    rerender(
      <KapiuaraModal open hideHeader aria-labelledby="propio" onClose={() => {}}>
        <h2 id="propio">Encabezado propio</h2>
      </KapiuaraModal>
    );
    expect(screen.getByRole("dialog", { name: "Encabezado propio" })).toBeInTheDocument();
  });

  it("hideHeader usa aria-label con el título", () => {
    renderSuave(
      <KapiuaraModal open title="Vista previa" hideHeader onClose={() => {}}>
        <p>Contenido</p>
      </KapiuaraModal>
    );
    expect(screen.getByRole("dialog", { name: "Vista previa" })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user } = renderSuave(<Opener />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
