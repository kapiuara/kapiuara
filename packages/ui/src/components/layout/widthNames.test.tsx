import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiAuthLayout } from "./KapiAuthLayout";
import { KapiPageHeader } from "./KapiPageHeader";

/*
 * Los anchos de columna con nombre (`sm` … `xl`) son la escala `--kapi-width-*`, no la de espacios:
 * `maxWidth="lg"` es una columna de 1180px, no 20px de relleno.
 */
describe("anchos de columna con nombre", () => {
  it("KapiPageHeader hero: maxWidth con nombre es el token de ancho", () => {
    renderKapi(<KapiPageHeader variant="hero" maxWidth="lg" title="Inicio" />);
    expect(screen.getByRole("banner").style.getPropertyValue("--kapi-pageheader-max")).toBe(
      "var(--kapi-width-lg)"
    );
  });

  it("KapiAuthLayout: formWidth con nombre es el token de ancho", () => {
    const { container } = renderKapi(
      <KapiAuthLayout formWidth="sm">
        <form aria-label="f" />
      </KapiAuthLayout>
    );
    expect(
      container
        .querySelector<HTMLElement>(".kapi-auth")!
        .style.getPropertyValue("--kapi-authlayout-form-width")
    ).toBe("var(--kapi-width-sm)");
  });

  it("KapiAppFrame: panelWidth sigue siendo número o largo CSS (un nombre de espacio no se traduce)", () => {
    const { container } = renderKapi(
      <KapiAppFrame layout="fixed" panelWidth="16rem" header={<span>x</span>}>
        y
      </KapiAppFrame>
    );
    expect(
      container.querySelector<HTMLElement>(".kapi-frame")!.style.getPropertyValue("--kapi-frame-panel")
    ).toBe("16rem");
  });
});
