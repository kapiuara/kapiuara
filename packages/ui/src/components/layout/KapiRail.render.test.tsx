import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { createFakeRouter, expectSpaNavigation } from "../../test/fakeRouter";
import { renderKapi } from "../../test/renderKapi";
import { KapiRail } from "./KapiRail";

/*
 * `render` por ítem del rail. Un `href` es un `<a>` nativo: navega con carga COMPLETA de página, que en una
 * SPA tira el estado de la app. `render` es el camino de navegación sin recarga. Ver `navigationRender.test.tsx`
 * para el porqué de las aserciones (mecanismo, no clase).
 */
describe("KapiRail · render por ítem", () => {
  it("un ítem con `render` es el <Link> del router: SPA, con la clase y `aria-current` del rail", () => {
    const { Link, navigate } = createFakeRouter();
    renderKapi(
      <KapiRail
        activeId="inicio"
        items={[
          { id: "inicio", label: "Inicio", icon: null, href: "/recarga-completa", render: <Link to="/" /> },
          { id: "otro", label: "Otro", icon: null }
        ]}
      />
    );
    const item = screen.getByRole("link", { name: "Inicio" });
    expect(item).toHaveClass("kapi-rail__item", "kapi-rail__item--on");
    expect(item).toHaveAttribute("aria-current", "page");
    expectSpaNavigation(item, { to: "/", navigate });
  });

  it("el handler del consumidor corre; ni `render` ni `href` llaman a `onSelect` (el enlace navega solo)", () => {
    const { Link } = createFakeRouter();
    const onSelect = vi.fn();
    const orden: string[] = [];
    renderKapi(
      <KapiRail
        onSelect={(id) => {
          onSelect(id);
          orden.push("select");
        }}
        items={[
          {
            id: "a",
            label: "Uno",
            icon: null,
            render: <Link to="/uno" onClick={() => orden.push("link")} />
          },
          { id: "b", label: "Dos", icon: null, href: "#dos" },
          { id: "c", label: "Tres", icon: null }
        ]}
      />
    );
    fireEvent.click(screen.getByRole("link", { name: "Uno" }));
    expect(orden).toEqual(["link"]);
    fireEvent.click(screen.getByRole("link", { name: "Dos" }));
    expect(onSelect).not.toHaveBeenCalled();
    // Los botones del mismo rail siguen avisando: es el `onSelect` que ya navegaba para ellos.
    fireEvent.click(screen.getByRole("button", { name: "Tres" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("c");
  });

  it("en `compact` el nombre accesible (con el aviso) viaja al <Link>", () => {
    const { Link } = createFakeRouter();
    renderKapi(
      <KapiRail
        variant="compact"
        items={[
          {
            id: "a",
            label: "Uno",
            icon: null,
            badge: 3,
            badgeLabel: "3 vencidos",
            render: <Link to="/uno" />
          }
        ]}
      />
    );
    expect(screen.getByRole("link", { name: "Uno 3 vencidos" })).toHaveAttribute("data-router-link");
  });

  it("`newTab` con `render` agrega target y rel seguros al elemento del consumidor", () => {
    const { Link } = createFakeRouter();
    renderKapi(
      <KapiRail items={[{ id: "a", label: "Uno", icon: null, newTab: true, render: <Link to="/uno" /> }]} />
    );
    const item = screen.getByRole("link", { name: /Uno/ });
    expect(item).toHaveAttribute("target", "_blank");
    expect(item).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("no tiene violaciones de axe", async () => {
    const { Link } = createFakeRouter();
    const { container } = renderKapi(
      <KapiRail
        activeId="a"
        items={[
          { id: "a", label: "Uno", icon: null, render: <Link to="/uno" /> },
          { id: "b", label: "Dos", icon: null }
        ]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
