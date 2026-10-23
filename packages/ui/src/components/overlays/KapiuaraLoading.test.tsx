import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraLoading } from "./KapiuaraLoading";

describe("KapiuaraLoading (DOM)", () => {
  it("cerrado no renderiza nada", () => {
    renderKapiuara(<KapiuaraLoading open={false} />);
    expect(screen.queryByRole("alertdialog", { hidden: true })).not.toBeInTheDocument();
  });

  it("abierto es un alertdialog modal ocupado, nombrado por el mensaje", () => {
    renderKapiuara(<KapiuaraLoading open message="Guardando legajo…" />);
    const dialog = screen.getByRole("alertdialog", { name: "Guardando legajo…" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-busy", "true");
  });

  it("usa 'Cargando…' por defecto", () => {
    renderKapiuara(<KapiuaraLoading open />);
    expect(screen.getByRole("alertdialog", { name: "Cargando…" })).toBeInTheDocument();
  });

  it("es bloqueante: Escape no lo cierra", async () => {
    const { user } = renderKapiuara(<KapiuaraLoading open />);
    const dialog = screen.getByRole("alertdialog");
    dialog.focus();
    await user.keyboard("{Escape}");
    expect(dialog).toHaveAttribute("open");
  });

  it("al cerrarse devuelve el foco a donde estaba", () => {
    const { rerender } = renderKapiuara(
      <>
        <button type="button">Guardar</button>
        <KapiuaraLoading open={false} />
      </>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    button.focus();
    rerender(
      <>
        <button type="button">Guardar</button>
        <KapiuaraLoading open />
      </>
    );
    rerender(
      <>
        <button type="button">Guardar</button>
        <KapiuaraLoading open={false} />
      </>
    );
    expect(button).toHaveFocus();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<KapiuaraLoading open />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
