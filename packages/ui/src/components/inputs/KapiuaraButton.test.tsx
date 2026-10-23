import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { KapiuaraButton } from "./KapiuaraButton";

describe("KapiuaraButton (DOM)", () => {
  it("es type=button por defecto (no envía formularios sin querer)", () => {
    renderSuave(<KapiuaraButton>Guardar</KapiuaraButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "button");
  });

  it("deshabilitado no dispara onClick ni recibe foco por teclado", async () => {
    const onClick = vi.fn();
    const { user } = renderSuave(
      <KapiuaraButton disabled onClick={onClick}>
        Guardar
      </KapiuaraButton>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toBeDisabled();
    await user.click(button);
    await user.tab();
    expect(onClick).not.toHaveBeenCalled();
    expect(button).not.toHaveFocus();
  });

  it("Enter y Espacio lo activan", async () => {
    const onClick = vi.fn();
    const { user } = renderSuave(<KapiuaraButton onClick={onClick}>Guardar</KapiuaraButton>);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("estado de carga vía aria-busy + disabled (no hay prop `loading` propia)", async () => {
    const { container } = renderSuave(
      <KapiuaraButton disabled aria-busy="true">
        Guardando…
      </KapiuaraButton>
    );
    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute("aria-busy", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sólo ícono con aria-label no tiene violaciones de axe", async () => {
    const { container } = renderSuave(
      <>
        <KapiuaraButton variant="primary">Guardar</KapiuaraButton>
        <KapiuaraButton iconOnly aria-label="Cerrar" icon={<svg aria-hidden="true" />} />
      </>
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
