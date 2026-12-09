import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPerson } from "./KapiPerson";

describe("KapiPerson", () => {
  it("avatar decorativo, nombre y detalle; el nombre se lee una sola vez", async () => {
    const { container } = renderKapi(
      <KapiPerson name="Ana Pérez" detail="ana.perez@example.org" className="extra" data-testid="p" />
    );
    const root = screen.getByTestId("p");
    expect(root).toHaveClass("kapi-person", "extra");
    expect(root.querySelector(".kapi-avatar")).toHaveAttribute("aria-hidden", "true");
    expect(root.querySelector(".kapi-person__name")).toHaveTextContent("Ana Pérez");
    expect(root.querySelector(".kapi-person__detail")).toHaveTextContent("ana.perez@example.org");
    expect(screen.queryByRole("img")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin detail no dibuja la línea; avatarSize llega al avatar", () => {
    renderKapi(<KapiPerson name="Ana Pérez" avatarSize="lg" data-testid="p" />);
    const root = screen.getByTestId("p");
    expect(root.querySelector(".kapi-person__detail")).toBeNull();
    expect(root.querySelector(".kapi-avatar")).toHaveClass("kapi-avatar--lg");
  });
});

describe("KapiPerson en una celda de tabla", () => {
  // jsdom no mide: lo medido en Chrome (celda fija de 180px con un correo de 286px) fue que el
  // detalle pisaba la celda de al lado. El corte con «…» lo resuelve sin tocar la lista ni la
  // columna `flex`, donde el texto sigue partiendo.
  const css = readFileSync(join(import.meta.dirname, "KapiPerson.css"), "utf8");
  it.each(["name", "detail"])("%s se corta con «…» si no puede partir, y parte si puede", (parte) => {
    const regla = new RegExp(`\\.kapi-person__${parte} \\{[^}]*\\}`).exec(css)?.[0] ?? "";
    expect(regla).toMatch(/overflow-wrap: anywhere;/);
    expect(regla).toMatch(/overflow: hidden;/);
    expect(regla).toMatch(/text-overflow: ellipsis;/);
  });

  it("`initials` pisa las que salen del nombre; el nombre se sigue mostrando completo", async () => {
    const { container } = renderKapi(
      <KapiPerson name="María José de la Torre" initials="MT" data-testid="p" />
    );
    const root = screen.getByTestId("p");
    expect(root.querySelector(".kapi-avatar")).toHaveTextContent(/^MT$/);
    expect(root).not.toHaveAttribute("initials");
    expect(root.querySelector(".kapi-person__name")).toHaveTextContent("María José de la Torre");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin `initials` las arma desde el nombre, como antes", () => {
    renderKapi(<KapiPerson name="Ana Pérez" data-testid="p" />);
    expect(screen.getByTestId("p").querySelector(".kapi-avatar")).toHaveTextContent(/^AP$/);
  });
});
