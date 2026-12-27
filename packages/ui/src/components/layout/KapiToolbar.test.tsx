import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiToolbar, KapiToolbarSeparator } from "./KapiToolbar";

describe("KapiToolbar", () => {
  it("es un toolbar nombrado con un separador vertical; floating suma su clase", async () => {
    const { container, rerender } = renderKapi(
      <KapiToolbar aria-label="Controles del documento">
        <button type="button">Alejar</button>
        <KapiToolbarSeparator />
        <button type="button">Descargar</button>
      </KapiToolbar>
    );
    const barra = screen.getByRole("toolbar", { name: "Controles del documento" });
    expect(barra).not.toHaveClass("kapi-toolbar--floating");
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
    expect(await axe(container)).toHaveNoViolations();
    rerender(
      <KapiToolbar aria-label="Controles del documento" floating>
        <button type="button">Alejar</button>
      </KapiToolbar>
    );
    expect(screen.getByRole("toolbar")).toHaveClass("kapi-toolbar", "kapi-toolbar--floating");
  });

  it("`sticky` la fija arriba, y sin ella no lleva la clase", () => {
    const { rerender } = renderKapi(<KapiToolbar aria-label="Editor" />);
    expect(screen.getByRole("toolbar")).not.toHaveClass("kapi-toolbar--sticky");
    rerender(<KapiToolbar aria-label="Editor" sticky />);
    expect(screen.getByRole("toolbar")).toHaveClass("kapi-toolbar", "kapi-toolbar--sticky");
  });
});
