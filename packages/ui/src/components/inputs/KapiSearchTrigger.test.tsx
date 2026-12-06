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
    expect(container.querySelector("kbd.kapi-kbd")).toHaveTextContent("Ctrl K");
    await userEvent.click(boton);
    expect(abrir).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin shortcut no dibuja el atajo", () => {
    const { container } = renderKapi(<KapiSearchTrigger label="Buscar" />);
    expect(container.querySelector("kbd")).toBeNull();
  });

  it("en el celular quedan sólo la lupa (el CSS esconde texto y atajo)", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiSearchTrigger.css"), "utf8");
    expect(css).toMatch(
      /@media \(max-width: 48rem\)[\s\S]*__label, \.kapi-searchtrigger__kbd\) \{\s*display: none/
    );
  });
});
