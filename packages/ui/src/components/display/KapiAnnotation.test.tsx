import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAnnotation } from "./KapiAnnotation";

const native = { id: "an", className: "extra", style: { marginTop: 3 }, "data-testid": "an" } as const;

describe("KapiAnnotation (DOM): passthrough en el término", () => {
  it.each([
    ["span (tooltip)", {}],
    ["button (tooltip)", { onClick: () => {} }],
    ["span (popover)", { popover: { body: "Detalle" } }],
    ["button (popover)", { popover: { body: "Detalle" }, onClick: () => {} }]
  ] as const)("%s recibe id/className/style/data-*", (_, extra) => {
    renderKapi(
      <KapiAnnotation {...native} {...extra} info="Ayuda">
        CUIT
      </KapiAnnotation>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("id", "an");
    expect(term).toHaveClass("kapi-annotation", "extra");
    expect(term).toHaveStyle({ marginTop: "3px" });
  });

  it("el onMouseEnter del consumidor se llama y no rompe el hover del popover", async () => {
    const onMouseEnter = vi.fn();
    const { user } = renderKapi(
      <KapiAnnotation data-testid="an" popover={{ body: "Detalle" }} info="x" onMouseEnter={onMouseEnter}>
        CUIT
      </KapiAnnotation>
    );
    await user.hover(screen.getByTestId("an"));
    expect(onMouseEnter).toHaveBeenCalled();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Detalle");
  });

  it.each([
    ["span", {}],
    ["button", { onClick: () => {} }]
  ] as const)("popover %s: suma el aria-describedby del consumidor al del popover", (_, extra) => {
    renderKapi(
      <>
        <span id="hint">Pista</span>
        <KapiAnnotation
          {...extra}
          data-testid="an"
          aria-describedby="hint"
          popover={{ body: "Detalle" }}
          info="x"
        >
          CUIT
        </KapiAnnotation>
      </>
    );
    const term = screen.getByTestId("an");
    expect(term).toHaveAttribute("aria-describedby", "hint");
    fireEvent.focus(term);
    const popId = screen.getByRole("tooltip").id;
    expect(term.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", popId]);
  });

  it("aria-label nombra al término", async () => {
    const { container } = renderKapi(
      <KapiAnnotation aria-label="Clave fiscal" info="Ayuda" onClick={() => {}}>
        CUIT
      </KapiAnnotation>
    );
    expect(screen.getByRole("button", { name: "Clave fiscal" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiAnnotation (DOM): popover interactivo se descarta", () => {
  const ui = (
    <>
      <KapiAnnotation data-testid="an" popover={{ body: "Detalle" }} info="x" interactive>
        CUIT
      </KapiAnnotation>
      <p>Afuera</p>
    </>
  );

  it("un pointerdown dentro del popover no lo cierra; afuera sí", async () => {
    const { user } = renderKapi(ui);
    await user.hover(screen.getByTestId("an"));
    fireEvent.pointerDown(screen.getByRole("tooltip"));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByText("Afuera"));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("Escape en cualquier parte lo cierra", async () => {
    const { user } = renderKapi(ui);
    await user.hover(screen.getByTestId("an"));
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByTestId("an")).toHaveAttribute("data-dismissed");
  });
});
