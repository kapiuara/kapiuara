import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraPanelItem, KapiuaraPanelList } from "./KapiuaraPanelParts";

describe("KapiuaraPanelItem (DOM)", () => {
  it("sin `icon` el contenido queda igual que antes: hijos y luego `trailing`", () => {
    renderKapiuara(<KapiuaraPanelItem trailing={<span data-testid="t">3</span>}>Bandeja</KapiuaraPanelItem>);
    const button = screen.getByRole("button", { name: /^Bandeja/ });
    expect(button.querySelector(".kapiuara-ctxitem__icon")).toBeNull();
    expect(button.firstChild).toHaveTextContent("Bandeja");
    expect(button.lastChild).toBe(screen.getByTestId("t"));
  });

  it("`icon` va adelante en un contenedor aria-hidden y no cambia el nombre accesible", async () => {
    const { container } = renderKapiuara(
      <KapiuaraPanelList>
        <KapiuaraPanelItem active icon={<svg data-testid="ico" />} trailing={<span>3</span>}>
          Mi trabajo
        </KapiuaraPanelItem>
      </KapiuaraPanelList>
    );
    const button = screen.getByRole("button", { name: /^Mi trabajo/ });
    const icon = screen.getByTestId("ico").parentElement!;
    expect(icon).toHaveClass("kapiuara-ctxitem__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector(".kapiuara-ctxitem__lead")?.firstChild).toBe(icon);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });
});
