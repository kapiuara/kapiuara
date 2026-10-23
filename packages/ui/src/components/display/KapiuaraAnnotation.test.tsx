import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraAnnotation } from "./KapiuaraAnnotation";

const native = { id: "an", className: "extra", style: { marginTop: 3 }, "data-testid": "an" } as const;

describe("KapiuaraAnnotation (DOM): passthrough en el término", () => {
  it.each([
    ["span (tooltip)", {}],
    ["button (tooltip)", { onClick: () => {} }],
    ["span (popover)", { popover: { body: "Detalle" } }],
    ["button (popover)", { popover: { body: "Detalle" }, onClick: () => {} }]
  ] as const)("%s recibe id/className/style/data-*", (_, extra) => {
    renderKapiuara(
      <KapiuaraAnnotation {...native} {...extra} info="Ayuda">
        CUIT
      </KapiuaraAnnotation>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("id", "an");
    expect(term).toHaveClass("kapiuara-annotation", "extra");
    expect(term).toHaveStyle({ marginTop: "3px" });
  });

  it("el onMouseEnter del consumidor se llama y no rompe el hover del popover", async () => {
    const onMouseEnter = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraAnnotation data-testid="an" popover={{ body: "Detalle" }} info="x" onMouseEnter={onMouseEnter}>
        CUIT
      </KapiuaraAnnotation>
    );
    await user.hover(screen.getByTestId("an"));
    expect(onMouseEnter).toHaveBeenCalled();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Detalle");
  });

  it.each([
    ["span", {}],
    ["button", { onClick: () => {} }]
  ] as const)("popover %s: suma el aria-describedby del consumidor al del popover", (_, extra) => {
    renderKapiuara(
      <>
        <span id="hint">Pista</span>
        <KapiuaraAnnotation
          {...extra}
          data-testid="an"
          aria-describedby="hint"
          popover={{ body: "Detalle" }}
          info="x"
        >
          CUIT
        </KapiuaraAnnotation>
      </>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("aria-describedby", "hint");
    fireEvent.focus(term);
    const popId = screen.getByRole("tooltip").id;
    expect(term.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", popId]);
  });

  it("aria-label nombra al término", async () => {
    const { container } = renderKapiuara(
      <KapiuaraAnnotation aria-label="Clave fiscal" info="Ayuda" onClick={() => {}}>
        CUIT
      </KapiuaraAnnotation>
    );
    expect(screen.getByRole("button", { name: "Clave fiscal" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
