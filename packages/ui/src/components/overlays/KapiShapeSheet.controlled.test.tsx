import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiShapeSheet } from "./KapiShapeSheet";

// S10: KapiShapeSheet toma el estado abierto con los MISMOS nombres que KapiFab
// (`open` / `defaultOpen` / `onOpenChange`), controlado o no.

const fab = () => screen.getByRole("button", { name: "Abrir" });
const isOpen = (container: HTMLElement) =>
  container.querySelector(".kapi-shape")!.classList.contains("kapi-shape--open");

describe("KapiShapeSheet: controlado y sin controlar", () => {
  it("sin controlar: defaultOpen arranca abierto y avisa al cerrar", async () => {
    const onOpenChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiShapeSheet title="Rápido" label="Abrir" defaultOpen onOpenChange={onOpenChange}>
        Hola
      </KapiShapeSheet>
    );
    expect(isOpen(container)).toBe(true);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(isOpen(container)).toBe(false);
  });

  it("controlado sin actualizar `open`: queda quieto y avisa (FAB, Escape, click afuera)", async () => {
    const onOpenChange = vi.fn();
    const { user, container, rerender } = renderKapi(
      <KapiShapeSheet title="Rápido" label="Abrir" open={false} onOpenChange={onOpenChange}>
        Hola
      </KapiShapeSheet>
    );
    await user.click(fab());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(isOpen(container)).toBe(false);

    rerender(
      <KapiShapeSheet title="Rápido" label="Abrir" open onOpenChange={onOpenChange}>
        Hola
      </KapiShapeSheet>
    );
    expect(isOpen(container)).toBe(true);
    onOpenChange.mockClear();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(isOpen(container)).toBe(true);
    onOpenChange.mockClear();
    await user.click(document.body);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(isOpen(container)).toBe(true);
  });

  it("controlado de verdad: el padre abre y cierra, y el foco vuelve al FAB con Escape", async () => {
    const Harness = () => {
      const [open, setOpen] = useState(false);
      return (
        <KapiShapeSheet title="Rápido" label="Abrir" open={open} onOpenChange={setOpen}>
          <input aria-label="Nombre" />
        </KapiShapeSheet>
      );
    };
    const { user, container } = renderKapi(<Harness />);
    await user.click(fab());
    expect(isOpen(container)).toBe(true);
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(isOpen(container)).toBe(false);
    await waitFor(() => expect(fab()).toHaveFocus());
    expect(await axe(container)).toHaveNoViolations();
  });
});
