import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { SizesDemo } from "./SizesDemo";

describe("SizesDemo", () => {
  it("muestra los cinco pasos en controles e indicadores, sin violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<SizesDemo />);
    for (const size of ["xs", "sm", "md", "lg", "xl"]) {
      expect(container.querySelector(`.kapi-btn--${size}`), size).not.toBeNull();
      expect(container.querySelector(`.kapi-badge--${size}`), size).not.toBeNull();
    }
    expect(await axe(container)).toHaveNoViolations();
  });

  it("abre un modal con el ancho con nombre", async () => {
    const { user } = renderKapi(<SizesDemo />);
    await user.click(screen.getAllByRole("button", { name: "Abrir modal" })[1]!);
    expect(document.querySelector<HTMLElement>(".kapi-modal")!.style.width).toBe("var(--kapi-width-md)");
  });
});
