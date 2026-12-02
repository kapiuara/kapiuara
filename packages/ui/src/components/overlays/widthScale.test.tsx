import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiModal } from "./KapiModal";
import { KapiOffcanvas } from "./KapiOffcanvas";
import { resolveCompanionWidth } from "./offcanvasCompanion";
import { resolveInitialWidth } from "./offcanvasResize";
import { sizeVar } from "./offcanvasSide";

/* Anchos con nombre (`sm · md · lg · xl · full`) en los overlays, sobre `--kapi-width-*`. */
describe("anchos con nombre en los overlays", () => {
  it("el ancho del offcanvas acepta un nombre y lo escribe como su token", () => {
    expect(sizeVar("right", "lg", undefined, "520px")).toEqual({
      name: "--kapi-offc-width",
      value: "var(--kapi-width-lg)"
    });
    expect(sizeVar("left", "full", undefined, "520px").value).toBe("100%");
    // Un número y un largo CSS siguen igual.
    expect(sizeVar("right", 400, undefined, "520px").value).toBe("400px");
    expect(sizeVar("right", "40rem", undefined, "520px").value).toBe("40rem");
  });

  it("el redimensionado arranca de los px del nombre", () => {
    expect(resolveInitialWidth("md", 520)).toBe(880);
    expect(resolveInitialWidth("sm", 520)).toBe(640);
    expect(resolveInitialWidth("full", 520)).toBe(520);
  });

  it("el acompañante también acepta un nombre", () => {
    expect(resolveCompanionWidth("sm")).toBe("var(--kapi-width-sm)");
    expect(resolveCompanionWidth(360)).toBe("360px");
  });

  it('KapiOffcanvas width="md" publica el token', () => {
    renderKapi(
      <KapiOffcanvas open onClose={() => {}} title="Detalle" width="md">
        x
      </KapiOffcanvas>
    );
    const panel = document.querySelector<HTMLElement>(".kapi-offc");
    expect(
      panel?.closest<HTMLElement>("[style*='--kapi-offc-width']")?.style.getPropertyValue("--kapi-offc-width")
    ).toBe("var(--kapi-width-md)");
  });

  it("KapiModal width con nombre fija el ancho de la tarjeta; sin width manda size", () => {
    renderKapi(
      <KapiModal open onClose={() => {}} title="Ficha" width="lg">
        x
      </KapiModal>
    );
    const card = document.querySelector<HTMLElement>(".kapi-modal")!;
    expect(card.style.width).toBe("var(--kapi-width-lg)");
  });

  it("KapiModal sin width no escribe ancho inline", () => {
    renderKapi(
      <KapiModal open onClose={() => {}} title="Ficha" size="sm">
        x
      </KapiModal>
    );
    expect(document.querySelector<HTMLElement>(".kapi-modal")!.style.width).toBe("");
  });
});

describe("KapiSplitModal hereda width de KapiModal", () => {
  it("width con nombre fija el ancho de la tarjeta principal", async () => {
    const { KapiSplitModal } = await import("./KapiSplitModal");
    renderKapi(
      <KapiSplitModal open onClose={() => {}} title="Ficha" width="md">
        x
      </KapiSplitModal>
    );
    expect(document.querySelector<HTMLElement>(".kapi-modal")!.style.width).toBe("var(--kapi-width-md)");
  });
});
