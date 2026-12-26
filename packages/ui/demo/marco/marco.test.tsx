import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { MarcoInstitucional } from "./MarcoInstitucional";
import { SISTEMAS } from "./sistemas";

afterEach(() => localStorage.clear());

describe("Marco institucional (demo a pantalla completa)", () => {
  it.each(SISTEMAS.filter((s) => s.forma !== "rail").map((s) => [s.id, s.nombre] as const))(
    "%s: mismo marco, con su nombre y sus landmarks",
    async (id, nombre) => {
      const { container } = render(<MarcoInstitucional id={id} tema="light" />);
      // The frame's own `<header>` is the page banner (a `KapiPageHeader` inside `<main>` is not).
      expect(container.querySelector("header.kapi-frame__header")).toHaveTextContent(nombre);
      expect(screen.getByRole("main", { name: "Contenido" })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it("biblioteca: sin barra superior, el rail lleva su nombre y su color", async () => {
    const { container } = render(<MarcoInstitucional id="biblioteca" tema="light" />);
    expect(container.querySelector("header.kapi-frame__header")).toBeNull();
    const rail = screen.getByRole("navigation", { name: "Navegación principal" });
    expect(rail).toHaveAttribute("data-accent", "tonal");
    expect(within(rail).getByRole("img", { name: "Biblioteca" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("cada sistema lleva su propio color sobre la misma institución", () => {
    const colores = SISTEMAS.map((s) => {
      const { container, unmount } = render(<MarcoInstitucional id={s.id} tema="light" />);
      const raiz = container.querySelector<HTMLElement>(".kapi") as HTMLElement;
      const out = [raiz.style.getPropertyValue("--kapi-primary"), raiz.style.getPropertyValue("--kapi-bg")];
      unmount();
      return out;
    });
    expect(new Set(colores.map(([primary]) => primary)).size).toBe(SISTEMAS.length);
    expect(new Set(colores.map(([, bg]) => bg)).size).toBe(1);
  });
});
