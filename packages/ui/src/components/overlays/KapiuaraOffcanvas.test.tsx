import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraOffcanvas } from "./KapiuaraOffcanvas";

const Opener = ({ onClose, onExited }: { onClose?: () => void; onExited?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Filtros
      </button>
      <KapiuaraOffcanvas
        open={open}
        title="Filtros avanzados"
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        onExited={onExited}
      >
        <input aria-label="Desde" />
      </KapiuaraOffcanvas>
    </>
  );
};

describe("KapiuaraOffcanvas (DOM)", () => {
  it("cerrado no monta nada; al abrir es un dialog modal nombrado y el foco entra", async () => {
    const { user } = renderKapiuara(<Opener />);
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
    const { user } = renderKapiuara(<Opener onClose={onClose} onExited={onExited} />);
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
    const { user } = renderKapiuara(<Opener onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user } = renderKapiuara(<Opener />);
    await user.click(screen.getByRole("button", { name: "Filtros" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
