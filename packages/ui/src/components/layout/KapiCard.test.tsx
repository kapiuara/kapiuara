import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCard } from "./KapiCard";

describe("KapiCard interactive (DOM)", () => {
  it("por defecto no es interactiva: ni la clase del lift ni cursor", () => {
    const { container } = renderKapi(<KapiCard title="Materias">contenido</KapiCard>);
    expect(container.querySelector(".kapi-card")).not.toHaveClass("kapi-card--interactive");
  });

  it("con `interactive` agrega la clase del hover-lift en la raíz, sin tocar la estructura", () => {
    const { container } = renderKapi(
      <KapiCard interactive title="Plan de estudios">
        contenido
      </KapiCard>
    );
    const card = container.querySelector(".kapi-card");
    expect(card).toHaveClass("kapi-card--interactive");
    // Sigue siendo presentación: no se inventa rol ni foco (los pone el consumidor).
    expect(card).not.toHaveAttribute("role");
    expect(card).not.toHaveAttribute("tabindex");
    expect(screen.getByText("Plan de estudios")).toBeInTheDocument();
    expect(card).toHaveTextContent("contenido");
  });

  it("no rompe el passthrough: el rol y el handler del consumidor quedan en la raíz", async () => {
    const { container } = renderKapi(
      <KapiCard interactive role="button" tabIndex={0} aria-label="Abrir plan">
        contenido
      </KapiCard>
    );
    const card = screen.getByRole("button", { name: "Abrir plan" });
    expect(card).toHaveClass("kapi-card--interactive");
    expect(await axe(container)).toHaveNoViolations();
  });
});
