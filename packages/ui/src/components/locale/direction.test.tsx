import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiFab } from "../feedback/KapiFab";
import { KapiOffcanvas } from "../overlays/KapiOffcanvas";
import { KapiLocaleProvider } from "./KapiLocaleProvider";

/* S14: una sola fuente de dirección (`resolveDirection`): el `dir` declarado en el DOM (el que sigue el
   CSS) y, sin ninguno, el del `KapiLocaleProvider`. Antes Fab y Offcanvas tomaban primero el provider:
   con `KapiShell dir="ltr"` dentro de un provider `rtl` se daban vuelta contra su propio CSS. */

const root = () => document.querySelector<HTMLElement>(".kapi")!;
const panel = () => document.querySelector(".kapi-offc");
const wrapOf = (name: string) => screen.getByRole("button", { name }).closest(".kapi-fab-wrap");

describe("dirección: el DOM le gana al provider (DOM)", () => {
  it("Offcanvas side=end en una raíz dir=ltr dentro de un provider rtl abre a la derecha", () => {
    const view = renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiOffcanvas open={false} onClose={() => {}} title="Detalle" side="end" />
      </KapiLocaleProvider>
    );
    root().setAttribute("dir", "ltr");
    view.rerender(
      <KapiLocaleProvider dir="rtl">
        <KapiOffcanvas open onClose={() => {}} title="Detalle" side="end" />
      </KapiLocaleProvider>
    );
    expect(panel()).not.toHaveAttribute("data-side");
    expect(panel()).not.toHaveAttribute("dir");
  });

  it("Offcanvas side=end en una raíz dir=rtl sin provider abre a la izquierda", () => {
    const view = renderKapi(<KapiOffcanvas open={false} onClose={() => {}} title="Detalle" side="end" />);
    root().setAttribute("dir", "rtl");
    view.rerender(<KapiOffcanvas open onClose={() => {}} title="Detalle" side="end" />);
    expect(panel()).toHaveAttribute("data-side", "left");
  });

  it("Fab bottom-end en una raíz dir=ltr dentro de un provider rtl queda a la derecha", () => {
    const view = renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </KapiLocaleProvider>
    );
    root().setAttribute("dir", "ltr");
    view.rerender(
      <KapiLocaleProvider dir="rtl">
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </KapiLocaleProvider>
    );
    expect(wrapOf("Panel")).toHaveClass("kapi-fab-wrap--be", "kapi-fab-wrap--br");
  });

  it("sin dir en el DOM, el provider sigue mandando (Fab rtl a la izquierda)", () => {
    renderKapi(
      <KapiLocaleProvider dir="rtl">
        <KapiFab label="Panel" panel={<p>Contenido</p>} />
      </KapiLocaleProvider>
    );
    expect(wrapOf("Panel")).toHaveClass("kapi-fab-wrap--bl");
  });
});
