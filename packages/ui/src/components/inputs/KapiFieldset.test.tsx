import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFieldset } from "./KapiFieldset";

describe("KapiFieldset", () => {
  it("disabled apaga todos los controles nativos de adentro", () => {
    renderKapi(
      <KapiFieldset disabled>
        <input aria-label="Nombre" />
        <button type="button">Guardar</button>
      </KapiFieldset>
    );
    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("legend nombra al grupo; sin legend no se dibuja", async () => {
    const { container, rerender } = renderKapi(
      <KapiFieldset>
        <input aria-label="x" />
      </KapiFieldset>
    );
    expect(container.querySelector("legend")).toBeNull();
    rerender(
      <KapiFieldset legend="Contacto" className="mio">
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    const grupo = screen.getByRole("group", { name: "Contacto" });
    expect(grupo).toHaveClass("kapi-fieldset", "mio");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el CSS le saca el aspecto y el ancho mínimo del navegador", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiFieldset.css"), "utf8");
    expect(css).toMatch(/\.kapi \.kapi-fieldset \{[^}]*min-width: 0;[^}]*border: 0;/);
  });
});
