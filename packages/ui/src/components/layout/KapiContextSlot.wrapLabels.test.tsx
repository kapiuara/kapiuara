import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiPanelItem } from "./KapiPanelParts";

const LONG = "Estado de Recursos y Gastos por Unidad Académica";

describe("KapiContextSlot con `wrapLabels`", () => {
  it("todos sus KapiPanelItem pasan el texto largo a dos líneas sin poner `wrap` ítem por ítem", () => {
    renderKapi(
      <KapiContextSlot title="Contable" wrapLabels>
        <KapiPanelItem icon={<span>E</span>}>{LONG}</KapiPanelItem>
      </KapiContextSlot>
    );
    expect(screen.getByText(LONG)).toHaveClass("kapi-ctxitem__label--wrap");
  });

  it("un ítem con `wrap={false}` se queda en una línea aunque el panel tenga `wrapLabels`", () => {
    renderKapi(
      <KapiContextSlot title="Contable" wrapLabels>
        <KapiPanelItem icon={<span>E</span>} wrap={false}>
          {LONG}
        </KapiPanelItem>
      </KapiContextSlot>
    );
    expect(screen.getByText(LONG)).not.toHaveClass("kapi-ctxitem__label--wrap");
  });

  it("sin `wrapLabels` el ítem se recorta como siempre, con el nombre completo en `title`", () => {
    renderKapi(
      <KapiContextSlot title="Contable">
        <KapiPanelItem icon={<span>E</span>}>{LONG}</KapiPanelItem>
      </KapiContextSlot>
    );
    expect(screen.getByText(LONG)).toHaveAttribute("title", LONG);
    expect(screen.getByText(LONG)).not.toHaveClass("kapi-ctxitem__label--wrap");
  });
});
