import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiCloseReason } from "../closeReason";
import { KapiConfirm, type KapiConfirmTone } from "./KapiConfirm";

const Harness = ({
  variant,
  onConfirm,
  onClose
}: {
  variant?: KapiConfirmTone;
  onConfirm?: () => void;
  onClose?: (reason: KapiCloseReason) => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Borrar alumno
      </button>
      <KapiConfirm
        open={open}
        tone={variant ?? "danger"}
        title="¿Eliminar a Ana?"
        message="Esta acción no se puede deshacer."
        onConfirm={() => {
          onConfirm?.();
          setOpen(false);
        }}
        onClose={(reason) => {
          onClose?.(reason);
          setOpen(false);
        }}
      />
    </>
  );
};

describe("KapiConfirm (DOM)", () => {
  it("abre un dialog nombrado por el título con el foco en Cancelar", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("dialog", { name: "¿Eliminar a Ana?" })).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
  });

  it("confirmar llama onConfirm y el foco vuelve al disparador", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onConfirm={onConfirm} onClose={onClose} />);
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
    const { user } = renderKapi(<Harness onClose={onClose} />);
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
    ["danger", "Eliminar"],
    ["warning", "Continuar"],
    ["success", "Aceptar"],
    ["info", "Aceptar"],
    ["question", "Sí"]
  ] as const)("variant %s usa su label de confirmar por defecto", async (variant, label) => {
    const { user } = renderKapi(<Harness variant={variant} />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  /*
   * El default es `question` y no `danger`: la mayoría de las confirmaciones no borra nada, y un
   * tacho de basura sobre una acción reversible le miente a quien lo lee. Lo fijan estos dos tests
   * porque es la clase de cosa que un refactor vuelve a cambiar sin que nadie lo note.
   */
  it("sin `variant` es la pregunta neutra, no un borrado", () => {
    renderKapi(<KapiConfirm open title="¿Rechazar el expediente?" onConfirm={() => {}} onClose={() => {}} />);
    const dialog = screen.getByRole("dialog", { name: "¿Rechazar el expediente?" });
    expect(screen.getByRole("button", { name: "Sí" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar" })).not.toBeInTheDocument();
    expect(dialog.querySelector(".kapi-confirm__icon--question")).not.toBeNull();
    expect(dialog.querySelector(".kapi-confirm__icon--danger")).toBeNull();
  });

  it("un variant inexistente cae al neutro, igual que la ausencia", () => {
    renderKapi(
      <KapiConfirm
        open
        // Sólo llega desde JS sin tipos; el cast simula ese borde.
        tone={"nope" as KapiConfirmTone}
        title="¿Seguro?"
        onConfirm={() => {}}
        onClose={() => {}}
      />
    );
    const dialog = screen.getByRole("dialog", { name: "¿Seguro?" });
    expect(screen.getByRole("button", { name: "Sí" })).toBeInTheDocument();
    expect(dialog.querySelector(".kapi-confirm__icon--question")).not.toBeNull();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderKapi(<Harness />);
    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("loading deshabilita los botones, marca el de confirmar como ocupado e ignora Escape", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiConfirm open loading title="¿Enviar?" tone="question" onConfirm={() => {}} onClose={onClose} />
    );
    const confirm = screen.getByRole("button", { name: "Sí" });
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("cada camino de cierre reporta su razón", async () => {
    // Siete de los doce overlays no tenían NINGUNA aserción sobre la razón: el tipo la prometía y
    // nada verificaba cuál llegaba. Así pasaron en verde tres que reportaban la equivocada.
    const onClose = vi.fn();
    const { user } = renderKapi(<Harness onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenLastCalledWith("cancel");

    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenLastCalledWith("escape");

    await user.click(screen.getByRole("button", { name: "Borrar alumno" }));
    const dialog = document.querySelector("dialog")!;
    dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onClose).toHaveBeenLastCalledWith("backdrop");
  });

  it("error se muestra en un role=alert dentro del diálogo, sin violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiConfirm open title="¿Guardar?" error="Sin conexión" onConfirm={() => {}} onClose={() => {}} />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sin conexión");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiConfirm · input controlado", () => {
  it("al reabrir, el campo arranca vacío", async () => {
    const props = { title: "¿Rechazar?", input: { label: "Motivo" }, onConfirm: vi.fn(), onClose: vi.fn() };
    const { user, rerender } = renderKapi(<KapiConfirm open {...props} />);
    await user.type(screen.getByRole("textbox"), "viejo");
    rerender(<KapiConfirm open={false} {...props} />);
    rerender(<KapiConfirm open {...props} />);
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
});
