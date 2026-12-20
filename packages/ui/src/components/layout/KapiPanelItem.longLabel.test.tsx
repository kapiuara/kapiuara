import { screen } from "@testing-library/react";
import { Folder } from "lucide-react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelItem } from "./KapiPanelParts";

const LONG = "Estado de Recursos y Gastos por Unidad Académica";

describe("KapiPanelItem con un texto largo", () => {
  it("el texto recortado lleva el nombre completo como `title`", () => {
    renderKapi(<KapiPanelItem icon={<Folder />}>{LONG}</KapiPanelItem>);
    expect(screen.getByText(LONG)).toHaveAttribute("title", LONG);
  });

  it("con `wrap` el texto pasa a dos líneas en vez de recortarse", () => {
    renderKapi(
      <KapiPanelItem icon={<Folder />} wrap>
        {LONG}
      </KapiPanelItem>
    );
    expect(screen.getByText(LONG)).toHaveClass("kapi-ctxitem__label--wrap");
  });

  it("un `title` propio del ítem no se pisa ni se duplica en el texto", () => {
    renderKapi(
      <KapiPanelItem icon={<Folder />} title="Otro">
        {LONG}
      </KapiPanelItem>
    );
    expect(screen.getByRole("button")).toHaveAttribute("title", "Otro");
    expect(screen.getByText(LONG)).not.toHaveAttribute("title");
  });
});
