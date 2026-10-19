import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyAnnotation, type CapyAnnotationProps } from "./CapyAnnotation";

const native = { id: "an", className: "extra", style: { marginTop: 3 }, "data-testid": "an" } as const;

describe("CapyAnnotation (DOM): passthrough en el término", () => {
  it.each([
    ["span (tooltip)", {}],
    ["button (tooltip)", { onClick: () => {} }],
    ["span (popover)", { popover: { body: "Detalle" } }],
    ["button (popover)", { popover: { body: "Detalle" }, onClick: () => {} }]
  ] as const)("%s recibe id/className/style/data-*", (_, extra) => {
    renderSuave(
      <CapyAnnotation {...native} {...extra} info="Ayuda">
        CUIT
      </CapyAnnotation>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("id", "an");
    expect(term).toHaveClass("capy-annotation", "extra");
    expect(term).toHaveStyle({ marginTop: "3px" });
  });

  it("el onMouseEnter del consumidor se llama y no rompe el hover del popover", async () => {
    const onMouseEnter = vi.fn();
    const { user } = renderSuave(
      <CapyAnnotation data-testid="an" popover={{ body: "Detalle" }} info="x" onMouseEnter={onMouseEnter}>
        CUIT
      </CapyAnnotation>
    );
    await user.hover(screen.getByTestId("an"));
    expect(onMouseEnter).toHaveBeenCalled();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Detalle");
  });

  it.each([
    ["span", {}],
    ["button", { onClick: () => {} }]
  ] as const)("popover %s: suma el aria-describedby del consumidor al del popover", (_, extra) => {
    renderSuave(
      <>
        <span id="hint">Pista</span>
        <CapyAnnotation
          {...extra}
          data-testid="an"
          aria-describedby="hint"
          popover={{ body: "Detalle" }}
          info="x"
        >
          CUIT
        </CapyAnnotation>
      </>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("aria-describedby", "hint");
    fireEvent.focus(term);
    const popId = screen.getByRole("tooltip").id;
    expect(term.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", popId]);
  });

  it("aria-label nativo no es aceptado: el nombre lo da ariaLabel", async () => {
    // @ts-expect-error aria-label es propio (se usa ariaLabel).
    const bad: CapyAnnotationProps = { "aria-label": "x", info: "y", children: "t" };
    expect(bad).toBeTruthy();
    const { container } = renderSuave(
      <CapyAnnotation ariaLabel="Clave fiscal" info="Ayuda" onClick={() => {}}>
        CUIT
      </CapyAnnotation>
    );
    expect(screen.getByRole("button", { name: "Clave fiscal" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
