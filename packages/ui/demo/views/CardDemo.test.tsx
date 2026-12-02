import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../src/test/renderKapi";
import { CardDemo } from "./CardDemo";

// La sección "interactive" del catálogo queda bajo el fold del `main.kapi-content` (scrollea), así
// que la regresión visual no la captura: este test es lo que prueba que el ejemplo está dibujado.
describe("CardDemo", () => {
  it("dibuja el ejemplo de card interactiva con su clase de hover-lift", () => {
    const { container } = renderKapi(<CardDemo />);
    const interactive = container.querySelectorAll(".kapi-card--interactive");
    expect(interactive).toHaveLength(1);
    expect(interactive[0]).toHaveTextContent("Plan de estudios");
  });

  it("las demás cards del catálogo siguen sin ser interactivas", () => {
    const { container } = renderKapi(<CardDemo />);
    const all = container.querySelectorAll(".kapi-card");
    expect(all.length).toBeGreaterThan(1);
    expect(container.querySelectorAll(".kapi-card:not(.kapi-card--interactive)").length).toBe(all.length - 1);
  });

  it("dibuja la card enlace del ejemplo de `render`", () => {
    renderKapi(<CardDemo />);
    const link = screen.getByRole("link", { name: /Menú de cuenta/ });
    expect(link).toHaveClass("kapi-card");
    expect(link).toHaveAttribute("href", "#/estructura/menu-cuenta");
  });
});
