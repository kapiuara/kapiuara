import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraBreadcrumb } from "./KapiuaraBreadcrumb";

describe("KapiuaraBreadcrumb (DOM)", () => {
  const setup = (onHome = vi.fn()) => {
    const utils = renderKapiuara(
      <KapiuaraBreadcrumb
        items={[{ label: "Inicio", onClick: onHome }, { label: "Personas" }, { label: "Ana Pérez" }]}
      />
    );
    return { ...utils, onHome };
  };

  it("es un nav nombrado; con onClick es botón, sin onClick texto y el último es la página actual", () => {
    setup();
    const nav = screen.getByRole("navigation", { name: "Ubicación" });
    expect(screen.getByRole("button", { name: "Inicio" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Personas" })).not.toBeInTheDocument();
    const current = screen.getByText("Ana Pérez");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: "Ana Pérez" })).not.toBeInTheDocument();
    expect(nav).toHaveTextContent("Inicio · Personas · Ana Pérez");
  });

  it("los separadores no se leen", () => {
    const { container } = setup();
    const separators = Array.from(container.querySelectorAll("span")).filter((s) => s.textContent === " · ");
    expect(separators).toHaveLength(2);
    separators.forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });

  it("activar un ítem con teclado llama su onClick", async () => {
    const { user, onHome } = setup();
    await user.tab();
    expect(screen.getByRole("button", { name: "Inicio" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it("aria-label nativo gana sobre el default", () => {
    renderKapiuara(<KapiuaraBreadcrumb aria-label="Migas" items={[{ label: "Inicio" }]} />);
    expect(screen.getByRole("navigation", { name: "Migas" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });
});
