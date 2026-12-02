import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { NavModelDemo } from "./NavModelDemo";

describe("NavModelDemo", () => {
  it("rail item → its last leaf, and a deep link leaves everything active", async () => {
    const { user, container } = renderKapi(<NavModelDemo />);
    const modules = () => within(screen.getByRole("navigation", { name: "Módulos" }));
    await user.click(screen.getByRole("button", { name: "Cerrados" }));
    await user.click(modules().getByRole("button", { name: /Ajustes/ }));
    expect(screen.getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-current", "page");
    await user.click(modules().getByRole("button", { name: /Trámites/ }));
    expect(screen.getByRole("button", { name: "Cerrados" })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("button", { name: /Vencidos$/ }));
    expect(screen.getByRole("button", { name: /^Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /^Vencidos/ })).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });
});
