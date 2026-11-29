import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSwitch } from "./KapiSwitch";

describe("KapiSwitch (DOM)", () => {
  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(<KapiSwitch aria-label="Notificaciones" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se llega con Tab y el track (único elemento visible) queda como hermano inmediato del input enfocado", async () => {
    const { user, container } = renderKapi(<KapiSwitch aria-label="Notificaciones" />);
    await user.tab();
    const input = screen.getByRole("switch", { name: "Notificaciones" });
    expect(input).toHaveFocus();
    // El input es invisible (opacity 0): el anillo de foco lo dibuja `input:focus-visible + .kapi-switch__track`.
    expect(input.nextElementSibling).toBe(container.querySelector(".kapi-switch__track"));
    expect(input.matches(".kapi-switch > input")).toBe(true);
  });

  it("Espacio lo alterna", async () => {
    const { user } = renderKapi(<KapiSwitch aria-label="Notificaciones" />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("switch")).toBeChecked();
  });
});

describe("ayuda al lado del interruptor", () => {
  /*
   * Igual que `KapiCheckbox`: la descripción vive DENTRO de la etiqueta, debajo del texto, y el
   * `<input>` la nombra por `aria-describedby`. Sin esto, migrar un `Switch` de Mantine con
   * `description` obligaba a envolverlo en un `KapiField` sólo para alojar una línea de texto.
   */
  it("la ayuda se anuncia y se dibuja bajo la etiqueta", async () => {
    const { container } = renderKapi(<KapiSwitch label="Notificaciones" help="Te avisamos por mail." />);
    const input = screen.getByRole("switch");
    const ayuda = screen.getByText("Te avisamos por mail.");
    expect(input).toHaveAccessibleDescription("Te avisamos por mail.");
    expect(container.querySelector(".kapi-switchfield")).toContainElement(ayuda);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin ayuda el marcado no cambia", () => {
    const { container } = renderKapi(<KapiSwitch label="Notificaciones" />);
    expect(container.querySelector(".kapi-switch__help")).toBeNull();
    expect(screen.getByRole("switch")).not.toHaveAttribute("aria-describedby");
  });
});

describe("la ayuda del interruptor no se mete en el nombre", () => {
  /* Mismo filo que en la casilla: el texto está dentro del `<label>` y se leería dos veces. */
  it("el nombre es la etiqueta y la ayuda sólo la descripción", () => {
    renderKapi(<KapiSwitch label="Avisos" help="Por mail." />);
    const s = screen.getByRole("switch");
    expect(s).toHaveAccessibleName("Avisos");
    expect(s).toHaveAccessibleDescription("Por mail.");
  });
});
