import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSearchTrigger } from "./KapiSearchTrigger";

describe("KapiSearchTrigger", () => {
  it("es un botón nombrado por label que abre la búsqueda; el atajo se ve con kbd", async () => {
    const abrir = vi.fn();
    const { container } = renderKapi(
      <KapiSearchTrigger
        label="Buscar en la wiki"
        shortcut="Ctrl K"
        aria-keyshortcuts="Control+K"
        onClick={abrir}
      />
    );
    const boton = screen.getByRole("button", { name: "Buscar en la wiki" });
    expect(boton).toHaveAttribute("type", "button");
    expect(boton).toHaveAttribute("aria-keyshortcuts", "Control+K");
    // El gate de Chromium marcó label-content-name-mismatch: el nombre sale del texto visible, sin
    // aria-label que lo pise, y el atajo dibujado no entra al nombre (lo anuncia aria-keyshortcuts).
    expect(boton).not.toHaveAttribute("aria-label");
    expect(container.querySelector(".kapi-searchtrigger__label")).not.toHaveAttribute("aria-hidden");
    expect(container.querySelector("kbd")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("kbd.kapi-kbd")).toHaveTextContent("Ctrl K");
    await userEvent.click(boton);
    expect(abrir).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin shortcut no dibuja el atajo", () => {
    const { container } = renderKapi(<KapiSearchTrigger label="Buscar" />);
    expect(container.querySelector("kbd")).toBeNull();
  });

  it("en el celular queda sólo la lupa, y el texto sigue siendo el nombre (recortado, no oculto)", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiSearchTrigger.css"), "utf8");
    const movil = css.slice(css.indexOf("@media (max-width: 48rem)"));
    const etiqueta = /\.kapi-searchtrigger__label \{[^}]*\}/.exec(movil)?.[0] ?? "";
    expect(etiqueta).toMatch(/clip-path: inset\(50%\)/);
    expect(etiqueta).not.toMatch(/display: none/);
    expect(movil).toMatch(/\.kapi-searchtrigger__kbd \{\s*display: none/);
  });
});
