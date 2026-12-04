import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterChips } from "./KapiFilterChips";
import type { KapiFilterChipItem } from "./filterChipsLogic";

const ITEMS: KapiFilterChipItem[] = [
  { id: "todos", label: "Todos", count: 92 },
  { id: "activos", label: "Activos", count: 80, tone: "success" },
  { id: "baja", label: "Baja", count: 12, tone: "danger" }
];

const Harness = ({ onChange }: { onChange?: (id: string) => void }) => {
  const [value, setValue] = useState("activos");
  return (
    <KapiFilterChips
      items={ITEMS}
      value={value}
      onChange={(id) => {
        onChange?.(id);
        setValue(id);
      }}
    />
  );
};

const chips = () => screen.getAllByRole("button");

describe("KapiFilterChips (DOM)", () => {
  it("es un grupo nombrado de toggles; sólo el activo está en el orden de tabulación", () => {
    renderKapi(<Harness />);
    expect(screen.getByRole("group", { name: "Filtros" })).toBeInTheDocument();
    const [todos, activos, baja] = chips();
    expect(activos).toHaveAttribute("aria-pressed", "true");
    expect(todos).toHaveAttribute("aria-pressed", "false");
    expect(activos).toHaveAttribute("tabindex", "0");
    expect(todos).toHaveAttribute("tabindex", "-1");
    expect(baja).toHaveAttribute("tabindex", "-1");
  });

  it("el contador forma parte del nombre accesible (y la píldora visual se oculta)", () => {
    renderKapi(<Harness />);
    const [todos] = chips();
    expect(todos!.getAttribute("aria-label")).toMatch(/Todos/);
    expect(todos!.getAttribute("aria-label")).toMatch(/92/);
    expect(todos!.querySelector(".kapi-filterpill__count")).toHaveAttribute("aria-hidden", "true");
  });

  it("lleva su propia clase y NO la base `kapi-filterchip`, que es de otro componente", () => {
    // La píldora redeclaraba `.kapi-filterchip` —el control de filtro de styles/kapi.css— y le
    // ganaba por orden del bundle, rompiendo a sus tres consumidores. Acá se afirma el lado del
    // DOM: ningún chip vuelve a pedir esa clase. El lado del CSS, en styles/cssOwnership.test.ts.
    renderKapi(<Harness />);
    for (const chip of chips()) {
      expect(chip.classList.contains("kapi-filterpill")).toBe(true);
      expect(chip.classList.contains("kapi-filterchip")).toBe(false);
    }
  });

  it("Tab entra al chip activo; flechas (con vuelta) y Home/End mueven el foco sin elegir", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    const [todos, activos, baja] = chips();
    await user.tab();
    expect(activos).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(baja).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(todos).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(baja).toHaveFocus();
    await user.keyboard("{Home}");
    expect(todos).toHaveFocus();
    await user.keyboard("{End}");
    expect(baja).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Enter/Space o click eligen y mueven el tab stop", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Harness onChange={onChange} />);
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith("baja");
    const [todos, , baja] = chips();
    expect(baja).toHaveAttribute("aria-pressed", "true");
    expect(baja).toHaveAttribute("tabindex", "0");
    await user.keyboard("{Home} ");
    expect(onChange).toHaveBeenLastCalledWith("todos");
    await user.click(baja!);
    expect(onChange).toHaveBeenLastCalledWith("baja");
    expect(todos).toHaveAttribute("aria-pressed", "false");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiFilterChips: el estado elegido no es sólo color", () => {
  it("sólo el chip elegido lleva el tilde, y el tilde es decorativo", async () => {
    renderKapi(<Harness />);
    const [todos, activos] = chips();
    expect(activos?.querySelector(".kapi-filterpill__check")).toHaveAttribute("aria-hidden", "true");
    expect(todos?.querySelector(".kapi-filterpill__check")).toBeNull();
    expect(activos).toHaveAttribute("aria-pressed", "true");
    expect(todos).toHaveAttribute("aria-pressed", "false");
  });

  it("la píldora sin elegir tiene relleno sólido, también deshabilitada (no queda hueca sobre un fondo teñido)", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiFilterChips.css"), "utf8");
    expect(css).not.toMatch(/background:\s*transparent/);
    expect(css).toMatch(/\.kapi-filterpill\s*\{[^}]*background:\s*var\(--kapi-card\)/);
    expect(css).toMatch(
      /\.kapi-filterpill:disabled:not\(\.is-on\):hover\s*\{\s*background:\s*var\(--kapi-card\)/
    );
  });
});
