import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRef } from "react";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiUnstyledButton } from "./KapiUnstyledButton";

describe("KapiUnstyledButton", () => {
  it("es un <button type=button> con la clase propia, sin violaciones de axe", async () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    const { container, user } = renderKapi(
      <KapiUnstyledButton ref={ref} onClick={onClick} className="extra" aria-current="true">
        Norma 12
      </KapiUnstyledButton>
    );
    const boton = screen.getByRole("button", { name: "Norma 12" });
    expect(boton).toHaveAttribute("type", "button");
    expect(boton).toHaveClass("kapi-unstyled-btn", "extra");
    expect(boton).not.toHaveClass("kapi-unstyled-btn--full");
    expect(boton).toHaveAttribute("aria-current", "true");
    expect(ref.current).toBe(boton);
    await user.click(boton);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("fullWidth suma su modificador; type se puede pisar", () => {
    renderKapi(
      <KapiUnstyledButton fullWidth type="submit">
        Enviar
      </KapiUnstyledButton>
    );
    const boton = screen.getByRole("button", { name: "Enviar" });
    expect(boton).toHaveClass("kapi-unstyled-btn--full");
    expect(boton).toHaveAttribute("type", "submit");
  });

  it("el CSS borra el aspecto del user-agent y hereda letra, color y alineación", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiUnstyledButton.css"), "utf8");
    const regla = /\.kapi \.kapi-unstyled-btn\s*\{([^}]*)\}/.exec(css)?.[1];
    for (const decl of [
      /background:\s*none/,
      /border:\s*0/,
      /padding:\s*0/,
      /font:\s*inherit/,
      /color:\s*inherit/,
      /text-align:\s*inherit/
    ])
      expect(regla).toMatch(decl);
  });

  it("render lo dibuja como enlace, sin type, con sus clases y el ref", () => {
    const ref = createRef<HTMLButtonElement>();
    renderKapi(
      <KapiUnstyledButton fullWidth render={<a href="/normas/12" />} ref={ref}>
        <span className="kapi-unstyled-btn__title">Resolución 12</span>
      </KapiUnstyledButton>
    );
    const enlace = screen.getByRole("link", { name: "Resolución 12" });
    expect(enlace).toHaveClass("kapi-unstyled-btn", "kapi-unstyled-btn--full");
    expect(enlace).not.toHaveAttribute("type");
    expect(ref.current).toBe(enlace);
  });
});
