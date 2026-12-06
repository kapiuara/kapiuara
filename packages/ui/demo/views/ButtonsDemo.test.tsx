import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { ButtonsDemo } from "./ButtonsDemo";

// El gate a11y de Chromium marcó `aria-allowed-role`: un <button role="listitem"> no es un ítem de
// lista. Las filas de KapiUnstyledButton van en <li> reales, y el botón conserva su rol.
describe("ButtonsDemo", () => {
  it("las filas de KapiUnstyledButton son botones dentro de <li>, sin roles cambiados", async () => {
    const { container } = renderKapi(<ButtonsDemo />);
    const lista = screen.getByRole("list", { name: "Normas recientes" });
    const items = within(lista).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.tagName).toBe("LI");
      expect(within(item).getByRole("button")).toHaveClass("kapi-unstyled-btn--full");
    }
    expect(container.querySelector('button[role="listitem"]')).toBeNull();
    expect(await axe(lista)).toHaveNoViolations();
  });
});
