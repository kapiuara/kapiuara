import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelItem, KapiPanelList } from "./KapiPanelParts";

describe("KapiPanelItem (DOM)", () => {
  it("sin `icon` el contenido queda igual que antes: hijos y luego `trailing`", () => {
    renderKapi(<KapiPanelItem trailing={<span data-testid="t">3</span>}>Bandeja</KapiPanelItem>);
    const button = screen.getByRole("button", { name: /^Bandeja/ });
    expect(button.querySelector(".kapi-ctxitem__icon")).toBeNull();
    expect(button.firstChild).toHaveTextContent("Bandeja");
    expect(button.lastChild).toBe(screen.getByTestId("t"));
  });

  it("`icon` va adelante en un contenedor aria-hidden y no cambia el nombre accesible", async () => {
    const { container } = renderKapi(
      <KapiPanelList>
        <KapiPanelItem active icon={<svg data-testid="ico" />} trailing={<span>3</span>}>
          Mi trabajo
        </KapiPanelItem>
      </KapiPanelList>
    );
    const button = screen.getByRole("button", { name: /^Mi trabajo/ });
    const icon = screen.getByTestId("ico").parentElement!;
    expect(icon).toHaveClass("kapi-ctxitem__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector(".kapi-ctxitem__lead")?.firstChild).toBe(icon);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });
});
