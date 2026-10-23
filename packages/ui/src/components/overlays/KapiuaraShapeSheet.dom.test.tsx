import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraShapeSheet } from "./KapiuaraShapeSheet";

describe("KapiuaraShapeSheet (DOM)", () => {
  it("al abrir enfoca el primer enfocable del contenido; Escape cierra y vuelve al FAB", async () => {
    const { user } = renderKapiuara(
      <KapiuaraShapeSheet title="Acción rápida" label="Abrir acción rápida">
        <input aria-label="Nombre" />
      </KapiuaraShapeSheet>
    );
    await user.click(screen.getByRole("button", { name: "Abrir acción rápida" }));
    expect(screen.getByRole("dialog", { name: "Acción rápida" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Abrir acción rápida" })).toHaveFocus());
  });

  it("sin enfocables en el contenido, enfoca el panel; cerrar con el botón vuelve al FAB", async () => {
    const { user } = renderKapiuara(
      <KapiuaraShapeSheet title="Info" label="Abrir info">
        <p>Sólo texto</p>
      </KapiuaraShapeSheet>
    );
    await user.click(screen.getByRole("button", { name: "Abrir info" }));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Info" })).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Abrir info" })).toHaveFocus());
  });

  it("no tiene violaciones de axe (abierto)", async () => {
    const { user, container } = renderKapiuara(
      <KapiuaraShapeSheet title="Info" label="Abrir info">
        <p>Sólo texto</p>
      </KapiuaraShapeSheet>
    );
    await user.click(screen.getByRole("button", { name: "Abrir info" }));
    expect(await axe(container)).toHaveNoViolations();
  });
  it("aria-expanded refleja el estado; click afuera cierra sin robarle el foco al destino", async () => {
    const { user } = renderKapiuara(
      <>
        <KapiuaraShapeSheet title="Nota" label="Abrir nota">
          <input aria-label="Texto" />
        </KapiuaraShapeSheet>
        <input aria-label="Afuera" />
      </>
    );
    const fab = screen.getByRole("button", { name: "Abrir nota" });
    expect(fab).toHaveAttribute("aria-expanded", "false");
    await user.click(fab);
    expect(fab).toHaveAttribute("aria-expanded", "true");
    const outside = screen.getByRole("textbox", { name: "Afuera" });
    await user.click(outside);
    await waitFor(() => expect(fab).toHaveAttribute("aria-expanded", "false"));
    expect(outside).toHaveFocus();
  });

  it("no tiene violaciones de axe (cerrado)", async () => {
    const { container } = renderKapiuara(
      <KapiuaraShapeSheet title="Info" label="Abrir info">
        <p>Sólo texto</p>
      </KapiuaraShapeSheet>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
