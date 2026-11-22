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
});
