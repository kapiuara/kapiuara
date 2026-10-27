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

  it("loading marca aria-busy, conserva su nombre accesible y pasa axe", async () => {
    const { container } = renderKapi(<KapiButton loading>Guardando…</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardando…" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
    expect(button).toHaveClass("is-loading");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("loading no dispara onClick", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiButton loading onClick={onClick}>
        Guardar
      </KapiButton>
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("el spinner es aria-hidden y sigue siendo .kapi-spinner (gate de movimiento)", () => {
    renderKapi(<KapiButton loading>Guardar</KapiButton>);
    const spinner = screen.getByRole("button", { name: "Guardar" }).querySelector(".kapi-spinner");
    expect(spinner).toHaveAttribute("aria-hidden", "true");
  });

  it("sin loading no hay spinner ni aria-busy, y un aria-busy del consumidor se respeta", () => {
    renderKapi(<KapiButton aria-busy="true">Guardar</KapiButton>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button.querySelector(".kapi-spinner")).toBeNull();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("loading y disabled juntos: queda deshabilitado, y sacar loading respeta disabled", () => {
    const { rerender } = renderKapi(
      <KapiButton loading disabled>
        Guardar
      </KapiButton>
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toBeDisabled();
    rerender(
      <KapiButton disabled>Guardar</KapiButton>
    );
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("un type=submit con loading no envía el formulario con Enter", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
        <KapiButton type="submit" loading>
          Enviar
        </KapiButton>
      </form>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("el mismo formulario sin loading sí envía con Enter (control del test anterior)", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
        <KapiButton type="submit">Enviar</KapiButton>
      </form>
    );
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Ana{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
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
