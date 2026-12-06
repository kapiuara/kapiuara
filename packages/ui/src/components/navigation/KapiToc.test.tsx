import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiToc } from "./KapiToc";

const items = [
  { id: "a", label: "Uno", level: 2 },
  { id: "b", label: "Dos", level: 3 },
  { id: "c", label: "Tres", level: 4 }
];

describe("KapiToc", () => {
  it("es una navegación con nombre y enlaces a cada título", async () => {
    const { container } = renderKapi(<KapiToc items={items} />);
    expect(screen.getByRole("navigation", { name: "En esta página" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Uno" })).toHaveAttribute("href", "#a");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("corta por `maxLevel`", () => {
    renderKapi(<KapiToc items={items} maxLevel={3} />);
    expect(screen.queryByRole("link", { name: "Tres" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dos" })).toBeInTheDocument();
  });

  it('marca el activo con `aria-current="location"`, no con un color solamente', () => {
    // `location` es el valor que la especificación define para «dónde estoy en esta página».
    renderKapi(<KapiToc items={items} activeId="b" />);
    expect(screen.getByRole("link", { name: "Dos" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Uno" })).not.toHaveAttribute("aria-current");
  });

  it("controlado por `activeId`, un clic no cambia la marca por su cuenta", async () => {
    const onActiveIdChange = vi.fn();
    const { user } = renderKapi(<KapiToc items={items} activeId="a" onActiveIdChange={onActiveIdChange} />);
    await user.click(screen.getByRole("link", { name: "Dos" }));
    // Manda la app: avisa, pero la marca sigue donde el router la dejó.
    expect(screen.getByRole("link", { name: "Uno" })).toHaveAttribute("aria-current", "location");
  });

  it("sin títulos no dibuja nada", () => {
    const { container } = renderKapi(<KapiToc items={[]} />);
    expect(container.querySelector(".kapi-toc")).toBeNull();
  });

  it("sticky suma kapi-toc--sticky y lleva offset a --kapi-toc-top; sin sticky, nada", () => {
    const { rerender } = renderKapi(<KapiToc items={items} data-testid="t" offset={56} />);
    const nav = () => screen.getByTestId("t");
    expect(nav()).not.toHaveClass("kapi-toc--sticky");
    expect(nav().style.getPropertyValue("--kapi-toc-top")).toBe("");
    rerender(<KapiToc items={items} data-testid="t" offset={56} sticky style={{ color: "red" }} />);
    expect(nav()).toHaveClass("kapi-toc--sticky");
    expect(nav().style.getPropertyValue("--kapi-toc-top")).toBe("56px");
    expect(nav().style.color).toBe("red");
  });

  it("el CSS: sticky con scroll propio y enlaces de alto de dedo con puntero grueso", async () => {
    const { readFileSync } = await import("node:fs");
    const { dirname, join } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiToc.css"), "utf8");
    expect(css).toMatch(/\.kapi-toc--sticky\s*\{[^}]*position:\s*sticky[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(
      /@media \(pointer: coarse\)\s*\{\s*\.kapi-toc__link\s*\{[^}]*min-height:\s*var\(--kapi-tap\)/
    );
  });
});
