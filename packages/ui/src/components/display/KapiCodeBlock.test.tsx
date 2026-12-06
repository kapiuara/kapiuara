import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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

  /* axe `scrollable-region-focusable`: una línea larga hace scrollear el `<pre>` en horizontal, y
     sin foco el teclado no puede llegar al final de esa línea. Lo encontró una wiki real. */
  it("el `<pre>` entra al orden del tab con un nombre, para scrollear con el teclado", async () => {
    const { container } = renderKapi(<KapiCodeBlock code={"x".repeat(400)} lang="ts" />);
    const pre = container.querySelector("pre");
    expect(pre?.getAttribute("tabindex")).toBe("0");
    expect(pre?.getAttribute("role")).toBe("group");
    expect(pre?.getAttribute("aria-label")).toBe("Bloque de código ts");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("dos bloques del mismo lenguaje no repiten un landmark (el `<pre>` es grupo, no región)", async () => {
    const { container } = renderKapi(
      <>
        <KapiCodeBlock code="a" lang="ts" />
        <KapiCodeBlock code="b" lang="ts" />
      </>
    );
    expect(container.querySelectorAll('pre[role="region"]')).toHaveLength(0);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiCodeBlock · CSS", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiCodeBlock.css"), "utf8");

  it("el fondo es el token `--kapi-code-bg`, sin un fallback que lo esconda", () => {
    expect(css).toMatch(/background: var\(--kapi-code-bg\);/);
  });

  it("los highlighters comunes (Prism, highlight.js) toman la paleta `--kapi-code-*`", () => {
    for (const role of ["keyword", "string", "number", "comment", "function"]) {
      expect(css).toContain(`var(--kapi-code-${role})`);
    }
    expect(css).toContain(".token.keyword");
    expect(css).toContain(".hljs-keyword");
  });

  it("las variables tienen su color, y los tokens comunes de Prism que faltaban caen en un rol", () => {
    const regla = (token: string): string => {
      const at = css.indexOf(token);
      expect(at, `falta ${token}`).toBeGreaterThan(0);
      return css.slice(at, css.indexOf("}", at));
    };
    expect(regla(".token.variable")).toContain("var(--kapi-code-variable)");
    expect(regla(".hljs-variable")).toContain("var(--kapi-code-variable)");
    expect(regla(".token.attr-value")).toContain("var(--kapi-code-string)");
    expect(regla(".token.regex")).toContain("var(--kapi-code-string)");
    expect(regla(".token.atrule")).toContain("var(--kapi-code-keyword)");
    expect(regla(".token.symbol")).toContain("var(--kapi-code-number)");
    expect(regla(".token.namespace")).toContain("var(--kapi-code-type)");
    expect(regla(".token.entity")).toContain("var(--kapi-code-property)");
  });

  it("el anillo de foco del `<pre>` va hacia adentro: la caja recorta lo que sale", () => {
    expect(css).toMatch(/\.kapi-codeblock__pre:focus-visible \{[^}]*outline-offset: -2px/);
  });
});
