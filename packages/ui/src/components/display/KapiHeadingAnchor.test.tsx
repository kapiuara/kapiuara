import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiHeadingAnchor } from "./KapiHeadingAnchor";

const CSS = readFileSync(join(import.meta.dirname, "KapiHeadingAnchor.css"), "utf8");
const ROOT_CSS = readFileSync(join(import.meta.dirname, "../layout/KapiRoot.css"), "utf8");

describe("KapiHeadingAnchor", () => {
  it("es un enlace al id del título, con nombre accesible propio", async () => {
    const { container } = renderKapi(
      <h2 id="alta">
        Alta de usuarios <KapiHeadingAnchor target="alta" />
      </h2>
    );
    const ancla = screen.getByRole("link", { name: "Enlace a esta sección" });
    expect(ancla).toHaveAttribute("href", "#alta");
    expect(ancla).toHaveClass("kapi-anchorlink");
    expect(ancla).toHaveTextContent("#");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el nombre sale de labels, del proveedor o de aria-label", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ headingAnchor: { link: "Link to section" } }}>
        <KapiHeadingAnchor target="a" />
        <KapiHeadingAnchor target="b" labels={{ link: "Enlace a Baja" }} />
        <KapiHeadingAnchor target="c" aria-label="Enlace a Cierre" />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("link", { name: "Link to section" })).toHaveAttribute("href", "#a");
    expect(screen.getByRole("link", { name: "Enlace a Baja" })).toHaveAttribute("href", "#b");
    expect(screen.getByRole("link", { name: "Enlace a Cierre" })).toHaveAttribute("href", "#c");
  });

  it("aparece al pasar por el título o al enfocarla, y el salto deja el aire del token", () => {
    // En la raíz y no en esta hoja: el aire vale para cualquier ancla, con o sin esta pieza.
    expect(ROOT_CSS).toMatch(
      /:is\(h1, h2, h3, h4, h5, h6, :target\) \{\s*scroll-margin-top: var\(--kapi-scroll-offset\);/
    );
    expect(CSS).toMatch(
      /:hover > \.kapi-anchorlink,\s*\.kapi \.kapi-anchorlink:focus-visible \{\s*opacity: 1;/
    );
    expect(CSS).toMatch(/@media \(hover: none\) \{\s*\.kapi \.kapi-anchorlink \{\s*opacity: 1;/);
  });
});
