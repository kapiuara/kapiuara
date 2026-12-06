import { screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiPrevNext } from "./KapiPrevNext";

describe("KapiPrevNext", () => {
  it("dibuja una región con los dos enlaces, rótulo y título, sin violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiPrevNext
        prev={{ title: "Alta de usuarios", href: "/alta" }}
        next={{ title: "Bajas", href: "/bajas" }}
      />
    );
    const nav = screen.getByRole("navigation", { name: "Páginas vecinas" });
    expect(nav).toHaveClass("kapi-prevnext");
    const anterior = screen.getByRole("link", { name: /Anterior.*Alta de usuarios/ });
    const siguiente = screen.getByRole("link", { name: /Siguiente.*Bajas/ });
    expect(anterior).toHaveAttribute("href", "/alta");
    expect(siguiente).toHaveAttribute("href", "/bajas");
    expect(siguiente).toHaveClass("kapi-prevnext__link--next");
    expect(anterior).not.toHaveClass("kapi-prevnext__link--next");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin ninguno de los dos no dibuja nada; con uno solo, sólo ése", () => {
    const { container, rerender } = renderKapi(<KapiPrevNext />);
    expect(container.querySelector(".kapi-prevnext")).toBeNull();
    rerender(<KapiPrevNext next={{ title: "Bajas", href: "/bajas" }} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveClass("kapi-prevnext__link--next");
  });

  it("render dibuja el Link del router con el contenido adentro y encadena onClick", async () => {
    const Link = ({ to, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
      <a href={to} data-router="si" {...props} />
    );
    const onClick = vi.fn();
    const { user } = renderKapi(
      <KapiPrevNext prev={{ title: "Guía", render: <Link to="/guia" />, href: "/ignorado", onClick }} />
    );
    const link = screen.getByRole("link", { name: /Anterior.*Guía/ });
    expect(link).toHaveAttribute("data-router", "si");
    expect(link).toHaveAttribute("href", "/guia");
    expect(link).toHaveClass("kapi-prevnext__link");
    link.addEventListener("click", (e) => e.preventDefault());
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("los textos salen del locale y la prop gana; className y atributos van al nav", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ prevNext: { prev: "Previous", next: "Next" } }}>
        <KapiPrevNext
          className="extra"
          data-testid="pn"
          labels={{ region: "Same section" }}
          prev={{ title: "A", href: "/a" }}
          next={{ title: "B", href: "/b" }}
        />
      </KapiLocaleProvider>
    );
    const nav = screen.getByTestId("pn");
    expect(nav).toHaveClass("kapi-prevnext", "extra");
    expect(nav).toHaveAccessibleName("Same section");
    expect(screen.getByRole("link", { name: /Previous/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Next/ })).toBeInTheDocument();
  });
});
