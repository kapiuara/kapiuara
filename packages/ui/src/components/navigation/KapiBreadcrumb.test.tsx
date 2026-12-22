import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBreadcrumb } from "./KapiBreadcrumb";

describe("KapiBreadcrumb (DOM)", () => {
  const setup = (onHome = vi.fn()) => {
    const utils = renderKapi(
      <KapiBreadcrumb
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
    renderKapi(<KapiBreadcrumb aria-label="Migas" items={[{ label: "Inicio" }]} />);
    expect(screen.getByRole("navigation", { name: "Migas" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("muted suma kapi-breadcrumb--muted; por defecto no", () => {
    const items = [{ label: "Inicio", href: "/" }, { label: "Guías" }];
    const { rerender } = renderKapi(<KapiBreadcrumb items={items} />);
    const nav = screen.getByRole("navigation", { name: "Ubicación" });
    expect(nav).toHaveClass("kapi-breadcrumb");
    expect(nav).not.toHaveClass("kapi-breadcrumb--muted");
    rerender(<KapiBreadcrumb items={items} muted className="extra" />);
    expect(screen.getByRole("navigation", { name: "Ubicación" })).toHaveClass(
      "kapi-breadcrumb",
      "kapi-breadcrumb--muted",
      "extra"
    );
  });

  it("el CSS de muted gana con dos clases (sin depender del orden de las hojas)", async () => {
    const { readFileSync } = await import("node:fs");
    const { dirname, join } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiBreadcrumb.css"), "utf8");
    expect(css).toMatch(
      /\.kapi-breadcrumb\.kapi-breadcrumb--muted \.kapi-link\s*\{[^}]*color:\s*var\(--kapi-muted\)/
    );
    expect(css).toMatch(/\.kapi-breadcrumb\.kapi-breadcrumb--muted b\s*\{[^}]*color:\s*var\(--kapi-ink-2\)/);
  });
});
