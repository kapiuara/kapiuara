import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraSwitch } from "./KapiuaraSwitch";

describe("KapiuaraSwitch (DOM)", () => {
  it("sin violaciones de axe", async () => {
    const { container } = renderKapiuara(<KapiuaraSwitch aria-label="Notificaciones" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se llega con Tab y el track (único elemento visible) queda como hermano inmediato del input enfocado", async () => {
    const { user, container } = renderKapiuara(<KapiuaraSwitch aria-label="Notificaciones" />);
    await user.tab();
    const input = screen.getByRole("switch", { name: "Notificaciones" });
    expect(input).toHaveFocus();
    // El input es invisible (opacity 0): el anillo de foco lo dibuja `input:focus-visible + .kapiuara-switch__track`.
    expect(input.nextElementSibling).toBe(container.querySelector(".kapiuara-switch__track"));
    expect(input.matches(".kapiuara-switch > input")).toBe(true);
  });

  it("Espacio lo alterna", async () => {
    const { user } = renderKapiuara(<KapiuaraSwitch aria-label="Notificaciones" />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("switch")).toBeChecked();
  });
});
