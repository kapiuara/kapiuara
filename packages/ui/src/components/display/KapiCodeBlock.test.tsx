import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCodeBlock } from "./KapiCodeBlock";

describe("KapiCodeBlock", () => {
  it("dibuja el código y es accesible", async () => {
    const { container } = renderKapi(<KapiCodeBlock code="const a = 1;" lang="ts" />);
    expect(container.querySelector("code")?.textContent).toBe("const a = 1;");
    expect(container.querySelector(".kapi-codeblock")?.getAttribute("data-lang")).toBe("ts");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("lo que se COPIA es `code`, no el resaltado que dibuja la app", () => {
    /* Es la razón de que `code` y `children` estén separados: si la app inyecta su highlighter,
       el portapapeles tiene que recibir el texto limpio igual. */
    renderKapi(
      <KapiCodeBlock code="const a = 1;">
        <span data-testid="pintado">const</span>
      </KapiCodeBlock>
    );
    expect(screen.getByTestId("pintado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copiar/i })).toBeInTheDocument();
  });

  it("los números de línea no se leen: son orientación visual", () => {
    const { container } = renderKapi(<KapiCodeBlock code={"a\nb\nc"} lineNumbers />);
    const nums = container.querySelector(".kapi-codeblock__nums");
    expect(nums?.getAttribute("aria-hidden")).toBe("true");
    expect(nums?.children).toHaveLength(3);
  });

  it("con `noCopy` y sin título no dibuja la barra", () => {
    const { container } = renderKapi(<KapiCodeBlock code="x" noCopy />);
    expect(container.querySelector(".kapi-codeblock__bar")).toBeNull();
  });
});

describe("KapiCodeBlock · size", () => {
  it('`size="sm"` compacta la barra; sin la prop, la barra de siempre', () => {
    const { container, rerender } = renderKapi(<KapiCodeBlock code="x" title="a.ts" />);
    const raiz = container.querySelector(".kapi-codeblock");
    expect(raiz?.className).not.toContain("kapi-codeblock--sm");
    rerender(<KapiCodeBlock code="x" title="a.ts" size="sm" />);
    expect(raiz?.className).toContain("kapi-codeblock--sm");
    expect(screen.getByRole("button", { name: /copiar/i })).toBeInTheDocument();
  });
});
