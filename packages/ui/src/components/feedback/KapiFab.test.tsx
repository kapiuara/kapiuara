import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFab } from "./KapiFab";

describe("KapiFab con panel (DOM)", () => {
  it("click abre el panel junto al botón, con título y foco adentro; Escape cierra y devuelve el foco", async () => {
    const { user } = renderKapi(
      <KapiFab
        label="Simular permisos"
        panelTitle="Simular permisos"
        panel={<input aria-label="Buscar usuario" />}
      />
    );
    const main = screen.getByRole("button", { name: "Simular permisos" });
    expect(main).toHaveAttribute("aria-haspopup", "dialog");
    expect(main).toHaveAttribute("aria-expanded", "false");
    await user.click(main);
    const panel = screen.getByRole("dialog", { name: "Simular permisos" });
    expect(main).toHaveAttribute("aria-expanded", "true");
    expect(within(panel).getByRole("textbox", { name: "Buscar usuario" })).toHaveFocus();
    expect(panel).toHaveClass("kapi-fab-panel--up-end");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(main).toHaveFocus();
  });

  it("panel como función recibe close; la X del título también cierra", async () => {
    const { user } = renderKapi(
      <KapiFab
        label="Herramientas"
        panelTitle="Herramientas"
        panel={({ close }) => (
          <button type="button" onClick={close}>
            Aplicar
          </button>
        )}
      />
    );
    await user.click(screen.getByRole("button", { name: "Herramientas" }));
    await user.click(screen.getByRole("button", { name: "Aplicar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Herramientas" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("click afuera cierra salvo con keepOpen", async () => {
    const { user, rerender } = renderKapi(
      <>
        <button type="button">Afuera</button>
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(
      <>
        <button type="button">Afuera</button>
        <KapiFab label="Panel" panel={<p>Contenido</p>} keepOpen />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.getByRole("dialog", { name: "Panel" })).toBeInTheDocument();
  });

  it("open controlado avisa con onOpenChange", async () => {
    const onOpenChange = vi.fn();
    const Harness = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiFab
          label="Panel"
          panel={<p>Contenido</p>}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            onOpenChange(next);
          }}
        />
      );
    };
    const { user } = renderKapi(<Harness />);
    expect(screen.getByRole("dialog", { name: "Panel" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("position tl abre hacia abajo al inicio", async () => {
    const { user } = renderKapi(<KapiFab label="Panel" position="tl" panel={<p>Contenido</p>} />);
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(screen.getByRole("dialog")).toHaveClass("kapi-fab-panel--down-start");
  });

  it("sin panel sigue siendo un botón de acción (comportamiento previo)", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiFab label="Nuevo" onClick={onClick} />);
    const main = screen.getByRole("button", { name: "Nuevo" });
    expect(main).not.toHaveAttribute("aria-haspopup");
    await user.click(main);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sin violaciones de axe con el panel abierto", async () => {
    const { user } = renderKapi(
      <KapiFab label="Panel" panelTitle="Panel" panel={<input aria-label="Buscar" />} />
    );
    await user.click(screen.getByRole("button", { name: "Panel" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
