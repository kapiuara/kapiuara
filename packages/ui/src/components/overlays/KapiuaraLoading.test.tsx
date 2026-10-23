import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { KapiuaraLoading } from "./KapiuaraLoading";

describe("KapiuaraLoading (DOM)", () => {
  it("cerrado no renderiza nada", () => {
    renderSuave(<KapiuaraLoading open={false} />);
    expect(screen.queryByRole("alertdialog", { hidden: true })).not.toBeInTheDocument();
  });

  it("abierto es un alertdialog modal ocupado, nombrado por el mensaje", () => {
    renderSuave(<KapiuaraLoading open message="Guardando legajo…" />);
    const dialog = screen.getByRole("alertdialog", { name: "Guardando legajo…" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-busy", "true");
  });

  it("usa 'Cargando…' por defecto", () => {
    renderSuave(<KapiuaraLoading open />);
    expect(screen.getByRole("alertdialog", { name: "Cargando…" })).toBeInTheDocument();
  });

  it("es bloqueante: Escape no lo cierra", async () => {
    const { user } = renderSuave(<KapiuaraLoading open />);
    const dialog = screen.getByRole("alertdialog");
    dialog.focus();
    await user.keyboard("{Escape}");
    expect(dialog).toHaveAttribute("open");
  });

  it("al cerrarse devuelve el foco a donde estaba", () => {
    const { rerender } = renderSuave(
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
    const { container } = renderSuave(<KapiuaraLoading open />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
