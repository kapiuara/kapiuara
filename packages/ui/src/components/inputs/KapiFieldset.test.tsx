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

  it("without the new props it renders the legend and the children and nothing else", () => {
    renderKapi(
      <KapiFieldset legend="Contacto">
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    const group = screen.getByRole("group", { name: "Contacto" });
    expect(group).not.toHaveAttribute("aria-describedby");
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(group.querySelector(".kapi-field__req")).toBeNull();
    expect(group.querySelector(".kapi-help")).toBeNull();
    expect(group.className).toBe("kapi-fieldset");
  });

  it("required draws a hidden asterisk in the legend", () => {
    renderKapi(
      <KapiFieldset legend="Contacto" required>
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    const mark = document.querySelector("legend > .kapi-field__req");
    expect(mark).toHaveTextContent("*");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("group", { name: "Contacto" })).toBeInTheDocument();
  });

  it("help describes the group and goes below the children by default", async () => {
    const { container } = renderKapi(
      <KapiFieldset legend="Contacto" help="Al menos uno" aria-describedby="extra">
        <input aria-label="Correo" />
        <span id="extra">Extra</span>
      </KapiFieldset>
    );
    const group = screen.getByRole("group", { name: "Contacto" });
    const help = screen.getByText("Al menos uno");
    expect(group).toHaveAccessibleDescription("Extra Al menos uno");
    expect(group).toHaveClass("kapi-fieldset--help");
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("textbox").compareDocumentPosition(help)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("helpPosition above puts the help between the legend and the children", () => {
    renderKapi(
      <KapiFieldset legend="Contacto" help="Al menos uno" helpPosition="above">
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    const help = screen.getByText("Al menos uno");
    expect(help.previousElementSibling?.tagName).toBe("LEGEND");
    expect(help.compareDocumentPosition(screen.getByRole("textbox"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole("group")).toHaveAccessibleDescription("Al menos uno");
  });

  it("error marks the group invalid, alerts and keeps the help", async () => {
    const { container } = renderKapi(
      <KapiFieldset legend="Contacto" help="Al menos uno" error="Completa un contacto">
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    const group = screen.getByRole("group", { name: "Contacto" });
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Completa un contacto");
    expect(screen.getByRole("alert")).toHaveClass("kapi-help--err");
    expect(group).toHaveAccessibleDescription("Al menos uno Completa un contacto");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("invalid alone marks the group", () => {
    renderKapi(
      <KapiFieldset legend="Contacto" invalid>
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    expect(screen.getByRole("group")).toHaveAttribute("aria-invalid", "true");
  });

  it("errorAnnounce false drops the alert and keeps the link", () => {
    renderKapi(
      <KapiFieldset legend="Contacto" error="Completa un contacto" errorAnnounce={false}>
        <input aria-label="Correo" />
      </KapiFieldset>
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Completa un contacto")).not.toHaveAttribute("aria-live");
    expect(screen.getByRole("group")).toHaveAccessibleDescription("Completa un contacto");
  });

  it("el CSS le saca el aspecto y el ancho mínimo del navegador", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiFieldset.css"), "utf8");
    expect(css).toMatch(/\.kapi \.kapi-fieldset \{[^}]*min-width: 0;[^}]*border: 0;/);
  });
});
