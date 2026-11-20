import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { createFakeRouter, expectSpaNavigation } from "../../test/fakeRouter";
import { renderKapi } from "../../test/renderKapi";
import { KapiMenuButton } from "./KapiMenuButton";

describe("KapiMenuButton · render por ítem", () => {
  const setup = () => {
    const { Link, navigate } = createFakeRouter();
    const onClick = vi.fn();
    const utils = renderKapi(
      <KapiMenuButton
        label="Cuenta"
        items={[
          { label: "Perfil", href: "/recarga-completa", onClick, render: <Link to="/perfil" /> },
          { label: "Salir", onClick: () => {} }
        ]}
      />
    );
    return { ...utils, navigate, onClick };
  };

  it("el ítem es el <Link> del router, conserva el rol de menú y navega sin recargar", async () => {
    const { user, navigate, onClick } = setup();
    await user.click(screen.getByRole("button", { name: "Cuenta" }));
    const perfil = screen.getByRole("menuitem", { name: "Perfil" });
    expect(perfil).toHaveClass("kapi-ctxmenu__item");
    expectSpaNavigation(perfil, { to: "/perfil", navigate });
    // El `onClick` del ítem corre igual (después del handler del consumidor) y el menú se cierra.
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { user, container } = setup();
    await user.click(screen.getByRole("button", { name: "Cuenta" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
