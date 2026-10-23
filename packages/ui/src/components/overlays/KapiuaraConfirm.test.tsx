import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraConfirm, type KapiuaraConfirmVariant } from "./KapiuaraConfirm";

const Harness = ({
  variant,
  onConfirm,
  onClose
}: {
  variant?: KapiuaraConfirmVariant;
  onConfirm?: () => void;
  onClose?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Borrar alumno
      </button>
      <KapiuaraConfirm
        open={open}
        variant={variant}
        title="¿Eliminar a Ana?"
        message="Esta acción no se puede deshacer."
        onConfirm={() => {
          onConfirm?.();
          setOpen(false);
        }}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      />
    </>
  );
};

describe("KapiuaraConfirm (DOM)", () => {
  it("abre un dialog nombrado por el título con el foco en Cancelar", async () => {
    const { user } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("dialog", { name: "¿Eliminar a Ana?" })).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
  });

  it("confirmar llama onConfirm y el foco vuelve al disparador", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness onConfirm={onConfirm} onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Borrar alumno" });
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("Escape y Cancelar llaman onClose", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Borrar alumno" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
    await user.click(opener);
    await user.keyboard("{Enter}");
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["warning", "Continuar"],
    ["success", "Aceptar"],
    ["info", "Aceptar"],
    ["question", "Sí"]
  ] as const)("variant %s usa su label de confirmar por defecto", async (variant, label) => {
    const { user } = renderKapiuara(<Harness variant={variant} />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("loading deshabilita los botones, marca el de confirmar como ocupado e ignora Escape", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraConfirm
        open
        loading
        title="¿Enviar?"
        variant="question"
        onConfirm={() => {}}
        onClose={onClose}
      />
    );
    const confirm = screen.getByRole("button", { name: "Sí" });
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("error se muestra en un role=alert dentro del diálogo, sin violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <KapiuaraConfirm open title="¿Guardar?" error="Sin conexión" onConfirm={() => {}} onClose={() => {}} />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sin conexión");
    expect(await axe(container)).toHaveNoViolations();
  });
});
