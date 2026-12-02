import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiAppFooter } from "./KapiAppFooter";

describe("KapiAppFooter (DOM)", () => {
  it("dibuja copyright, enlaces en un <nav> con nombre y la versión", async () => {
    const { container } = renderKapi(
      <KapiAppFooter
        copyright="© 2026 Mi organización"
        links={
          <>
            <a href="/ayuda">Ayuda</a>
            <a href="/privacidad">Privacidad</a>
          </>
        }
        version="v1.4.0 · a1b2c3d"
      />
    );
    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveClass("kapi-appfooter");
    expect(footer).toHaveTextContent("© 2026 Mi organización");
    const nav = screen.getByRole("navigation", { name: "Enlaces del pie" });
    expect(nav).toContainElement(screen.getByRole("link", { name: "Ayuda" }));
    expect(container.querySelector(".kapi-appfooter__version")).toHaveTextContent("v1.4.0 · a1b2c3d");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin partes no deja cajas vacías", () => {
    const { container } = renderKapi(<KapiAppFooter version="v1" />);
    expect(container.querySelector(".kapi-appfooter__copyright")).toBeNull();
    expect(container.querySelector(".kapi-appfooter__links")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("`children` va al final, después de la versión", () => {
    const { container } = renderKapi(
      <KapiAppFooter version="v1">
        <span>extra</span>
      </KapiAppFooter>
    );
    const footer = container.querySelector(".kapi-appfooter")!;
    expect(footer.lastElementChild).toHaveTextContent("extra");
  });

  it("el nombre del <nav> sale del locale y de la prop", () => {
    const { rerender } = renderKapi(
      <KapiLocaleProvider labels={{ appFooter: { links: "Footer links" } }}>
        <KapiAppFooter links={<a href="/a">A</a>} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Footer links" })).toBeInTheDocument();
    rerender(
      <KapiLocaleProvider labels={{ appFooter: { links: "Footer links" } }}>
        <KapiAppFooter links={<a href="/a">A</a>} labels={{ links: "Legales" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Legales" })).toBeInTheDocument();
  });

  it("passthrough: ref, className, id; classNames por parte", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiAppFooter ref={ref} className="mio" id="pie" version="v1" classNames={{ version: "mi-version" }} />
    );
    const footer = screen.getByRole("contentinfo");
    expect(ref.current).toBe(footer);
    expect(footer).toHaveClass("kapi-appfooter", "mio");
    expect(footer).toHaveAttribute("id", "pie");
    expect(footer).toHaveAttribute("data-slot", "appFooter");
    expect(footer.querySelector(".kapi-appfooter__version")).toHaveClass("mi-version");
  });
});
