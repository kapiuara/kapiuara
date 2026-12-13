import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { NavModelDemo } from "./NavModelDemo";

describe("NavModelDemo", () => {
  it("rail item → its last leaf, and a deep link leaves everything active", async () => {
    const { user, container } = renderKapi(<NavModelDemo />);
    const modules = () => within(screen.getByRole("navigation", { name: "Módulos" }));
    // El primer marco: la tarjeta de `resolveToLeaf` tiene sus propios paneles debajo.
    const first = () =>
      within(
        screen.getByRole("region", { name: "Contenido del modelo" }).closest(".kapi-frame") as HTMLElement
      );
    await user.click(screen.getByRole("button", { name: "Cerrados" }));
    await user.click(modules().getByRole("button", { name: /Ajustes/ }));
    expect(first().getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-current", "page");
    await user.click(modules().getByRole("button", { name: /Trámites/ }));
    expect(screen.getByRole("button", { name: "Cerrados" })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("link", { name: /Vencidos$/ }));
    expect(screen.getByRole("button", { name: /^Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /^Vencidos/ })).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("an area id with resolveToLeaf: false marks no panel item and the breadcrumb ends at the area", () => {
    renderKapi(<NavModelDemo />);
    const area = within(
      screen.getByRole("region", { name: "Sólo el área" }).closest(".kapi-frame") as HTMLElement
    );
    expect(area.getByRole("button", { name: "Perfil" })).not.toHaveAttribute("aria-current");
    const resolved = within(
      screen
        .getByRole("region", { name: "Área resuelta a su primera hoja" })
        .closest(".kapi-frame") as HTMLElement
    );
    expect(resolved.getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-current", "page");
  });
});
