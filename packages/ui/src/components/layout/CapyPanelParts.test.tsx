import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyPanelItem, CapyPanelList } from "./CapyPanelParts";

describe("CapyPanelItem (DOM)", () => {
  it("sin `icon` el contenido queda igual que antes: hijos y luego `trailing`", () => {
    renderSuave(<CapyPanelItem trailing={<span data-testid="t">3</span>}>Bandeja</CapyPanelItem>);
    const button = screen.getByRole("button", { name: /^Bandeja/ });
    expect(button.querySelector(".capy-ctxitem__icon")).toBeNull();
    expect(button.firstChild).toHaveTextContent("Bandeja");
    expect(button.lastChild).toBe(screen.getByTestId("t"));
  });

  it("`icon` va adelante en un contenedor aria-hidden y no cambia el nombre accesible", async () => {
    const { container } = renderSuave(
      <CapyPanelList>
        <CapyPanelItem active icon={<svg data-testid="ico" />} trailing={<span>3</span>}>
          Mi trabajo
        </CapyPanelItem>
      </CapyPanelList>
    );
    const button = screen.getByRole("button", { name: /^Mi trabajo/ });
    const icon = screen.getByTestId("ico").parentElement!;
    expect(icon).toHaveClass("capy-ctxitem__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector(".capy-ctxitem__lead")?.firstChild).toBe(icon);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });
});
