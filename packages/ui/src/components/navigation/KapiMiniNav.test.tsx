import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiMiniNav } from "./KapiMiniNav";
import { MiniNavItem } from "./MiniNavItem";

describe("KapiMiniNav", () => {
  it("cada ítem va en su <li>, la lista queda a la vista en el panel plegado y se nombra", async () => {
    const { container } = renderKapi(
      <KapiMiniNav aria-label="Secciones">
        <MiniNavItem label="Inicio" />
        {false}
        <MiniNavItem label="Normas" active />
      </KapiMiniNav>
    );
    const lista = screen.getByRole("list", { name: "Secciones" });
    expect(lista).toHaveClass("kapi-mini-keep", "kapi-mininav");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
});
