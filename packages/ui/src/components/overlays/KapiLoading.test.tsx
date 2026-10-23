import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLoading } from "./KapiLoading";

describe("KapiLoading (DOM)", () => {
  it("cerrado no renderiza nada", () => {
    renderKapi(<KapiLoading open={false} />);
    expect(screen.queryByRole("alertdialog", { hidden: true })).not.toBeInTheDocument();
  });

  it("abierto es un alertdialog modal ocupado, nombrado por el mensaje", () => {
    renderKapi(<KapiLoading open message="Guardando legajo…" />);
    const dialog = screen.getByRole("alertdialog", { name: "Guardando legajo…" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-busy", "true");
  });

  it("usa 'Cargando…' por defecto", () => {
    renderKapi(<KapiLoading open />);
    expect(screen.getByRole("alertdialog", { name: "Cargando…" })).toBeInTheDocument();
  });

  it("es bloqueante: Escape no lo cierra", async () => {
    const { user } = renderKapi(<KapiLoading open />);
    const dialog = screen.getByRole("alertdialog");
    dialog.focus();
    await user.keyboard("{Escape}");
    expect(dialog).toHaveAttribute("open");
  });

  it("al cerrarse devuelve el foco a donde estaba", () => {
    const { rerender } = renderKapi(
      <>
        <button type="button">Guardar</button>
        <KapiLoading open={false} />
      </>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    button.focus();
    rerender(
      <>
        <button type="button">Guardar</button>
        <KapiLoading open />
      </>
    );
    rerender(
      <>
        <button type="button">Guardar</button>
        <KapiLoading open={false} />
      </>
    );
    expect(button).toHaveFocus();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<KapiLoading open />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
