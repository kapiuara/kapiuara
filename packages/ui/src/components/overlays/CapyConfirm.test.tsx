import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyConfirm, type CapyConfirmVariant } from "./CapyConfirm";

const Harness = ({
  variant,
  onConfirm,
  onCancel
}: {
  variant?: CapyConfirmVariant;
  onConfirm?: () => void;
  onCancel?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Borrar alumno
      </button>
      <CapyConfirm
        open={open}
        variant={variant}
        title="¿Eliminar a Ana?"
        message="Esta acción no se puede deshacer."
        onConfirm={() => {
          onConfirm?.();
          setOpen(false);
        }}
        onCancel={() => {
          onCancel?.();
          setOpen(false);
        }}
      />
    </>
  );
};

describe("CapyConfirm (DOM)", () => {
  it("abre un dialog nombrado por el título con el foco en Cancelar", async () => {
    const { user } = renderSuave(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("dialog", { name: "¿Eliminar a Ana?" })).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
  });

  it("confirmar llama onConfirm y el foco vuelve al disparador", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { user } = renderSuave(<Harness onConfirm={onConfirm} onCancel={onCancel} />);
    const opener = screen.getByRole("button", { name: "Borrar alumno" });
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("Escape y Cancelar llaman onCancel", async () => {
    const onCancel = vi.fn();
    const { user } = renderSuave(<Harness onCancel={onCancel} />);
    const opener = screen.getByRole("button", { name: "Borrar alumno" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
    await user.click(opener);
    await user.keyboard("{Enter}");
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["warning", "Continuar"],
    ["success", "Aceptar"]
  ] as const)("variant %s usa su label de confirmar por defecto", async (variant, label) => {
    const { user } = renderSuave(<Harness variant={variant} />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderSuave(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
