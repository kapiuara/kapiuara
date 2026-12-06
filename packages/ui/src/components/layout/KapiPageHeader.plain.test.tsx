import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";

const CSS = readFileSync(join(import.meta.dirname, "KapiPageHeader.css"), "utf8");

describe("KapiPageHeader variant plain", () => {
  it("misma disposición sin la banda, y sin pegarse ni achicarse por defecto", async () => {
    const { container } = renderKapi(
      <KapiPageHeader
        variant="plain"
        title="Usuarios"
        subtitle="Quién puede editar"
        actions={<button type="button">Agregar</button>}
      />
    );
    const head = container.querySelector(".kapi-pageheader");
    expect(head).toHaveClass("kapi-pageheader--plain");
    expect(head).not.toHaveClass("kapi-pageheader--sticky");
    expect(head).not.toHaveClass("kapi-pageheader--hero");
    expect(screen.getByRole("heading", { name: "Usuarios" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sticky explícito sigue mandando", () => {
    const { container } = renderKapi(<KapiPageHeader variant="plain" title="Usuarios" sticky />);
    expect(container.querySelector(".kapi-pageheader")).toHaveClass("kapi-pageheader--sticky");
  });

  it("el CSS quita fondo, borde, sombra y relleno lateral", () => {
    expect(CSS).toMatch(
      /\.kapi-pageheader\.kapi-pageheader--plain \{[^}]*padding-inline: 0;[^}]*background: transparent;[^}]*box-shadow: none;/
    );
  });

  it("default sigue siendo la barra pegada", () => {
    const { container } = renderKapi(<KapiPageHeader title="Usuarios" />);
    expect(container.querySelector(".kapi-pageheader")).toHaveClass("kapi-pageheader--sticky");
    expect(container.querySelector(".kapi-pageheader")).not.toHaveClass("kapi-pageheader--plain");
  });
});
