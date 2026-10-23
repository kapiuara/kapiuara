import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiButton } from "./KapiButton";

describe("KapiButton (DOM)", () => {
  it("es type=button por defecto (no envía formularios sin querer)", () => {
    renderKapi(<KapiButton>Guardar</KapiButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "button");
  });

  it("deshabilitado no dispara onClick ni recibe foco por teclado", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton disabled onClick={onClick}>
        Guardar
      </KapiButton>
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
    const { user } = renderKapi(<KapiButton onClick={onClick}>Guardar</KapiButton>);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("estado de carga vía aria-busy + disabled (no hay prop `loading` propia)", async () => {
    const { container } = renderKapi(
      <KapiButton disabled aria-busy="true">
        Guardando…
      </KapiButton>
    );
    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute("aria-busy", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sólo ícono con aria-label no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiButton variant="primary">Guardar</KapiButton>
        <KapiButton iconOnly aria-label="Cerrar" icon={<svg aria-hidden="true" />} />
      </>
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
