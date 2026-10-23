import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapySwitch } from "./CapySwitch";

describe("CapySwitch (DOM)", () => {
  it("sin violaciones de axe", async () => {
    const { container } = renderSuave(<CapySwitch aria-label="Notificaciones" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se llega con Tab y el track (único elemento visible) queda como hermano inmediato del input enfocado", async () => {
    const { user, container } = renderSuave(<CapySwitch aria-label="Notificaciones" />);
    await user.tab();
    const input = screen.getByRole("switch", { name: "Notificaciones" });
    expect(input).toHaveFocus();
    // El input es invisible (opacity 0): el anillo de foco lo dibuja `input:focus-visible + .capy-switch__track`.
    expect(input.nextElementSibling).toBe(container.querySelector(".capy-switch__track"));
    expect(input.matches(".capy-switch > input")).toBe(true);
  });

  it("Espacio lo alterna", async () => {
    const { user } = renderSuave(<CapySwitch aria-label="Notificaciones" />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("switch")).toBeChecked();
  });
});
