import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiText } from "./KapiText";

describe("KapiText (DOM)", () => {
  it("dibuja un <p> por defecto y `as` cambia el elemento", () => {
    const { rerender } = renderKapi(<KapiText>Hola</KapiText>);
    expect(screen.getByText("Hola").tagName).toBe("P");
    rerender(<KapiText as="span">Hola</KapiText>);
    expect(screen.getByText("Hola").tagName).toBe("SPAN");
  });

  it("las props semánticas cambian las clases del DOM", () => {
    renderKapi(
      <KapiText size="lg" tone="primary" weight="semibold" align="end">
        Texto
      </KapiText>
    );
    const el = screen.getByText("Texto");
    expect(el).toHaveClass("kapi-text--lg", "kapi-text--tone-primary", "kapi-text--w-semibold");
    expect(el).toHaveClass("kapi-text--align-end");
  });

  it("truncate con un número fija las líneas por custom property, no por un estilo suelto", () => {
    renderKapi(<KapiText truncate={3}>Largo</KapiText>);
    const el = screen.getByText("Largo");
    expect(el).toHaveClass("kapi-text--clamp");
    expect(el.style.getPropertyValue("--kapi-text-lines")).toBe("3");
  });

  it("as=code y as=kbd reusan las primitivas .kapi-code y .kapi-kbd", () => {
    renderKapi(
      <>
        <KapiText as="code">a</KapiText>
        <KapiText as="kbd">b</KapiText>
      </>
    );
    expect(screen.getByText("a")).toHaveClass("kapi-code");
    expect(screen.getByText("b")).toHaveClass("kapi-kbd");
  });

  it("passthrough: className se une, el style del consumidor gana y el ref llega al nodo", () => {
    const ref = createRef<HTMLElement>();
    renderKapi(
      <KapiText ref={ref} className="mia" style={{ color: "red" }} data-x="1" id="t">
        Hola
      </KapiText>
    );
    const el = screen.getByText("Hola");
    expect(el).toHaveClass("kapi-text", "mia");
    expect(el.style.color).toBe("red");
    expect(el).toHaveAttribute("data-x", "1");
    expect(ref.current).toBe(el);
  });

  it("render dibuja otro elemento y le entrega clases Y handlers (el handler distingue el bug)", async () => {
    const delConsumidor = vi.fn();
    const interno = vi.fn();
    const { user } = renderKapi(
      <KapiText size="sm" onClick={interno} render={<a href="#x" onClick={delConsumidor} />}>
        Link
      </KapiText>
    );
    const el = screen.getByText("Link");
    expect(el.tagName).toBe("A");
    expect(el).toHaveClass("kapi-text", "kapi-text--sm");
    await user.click(el);
    expect(delConsumidor).toHaveBeenCalledTimes(1);
    expect(interno).toHaveBeenCalledTimes(1);
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <>
        <KapiText>Uno</KapiText>
        <KapiText muted size="xs">
          Dos
        </KapiText>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiText break", () => {
  it("llega al elemento como clase", () => {
    renderKapi(<KapiText break="all">https://ejemplo.com/una/ruta/muy/larga</KapiText>);
    expect(screen.getByText(/ejemplo/)).toHaveClass("kapi-text--break-all");
  });
});

describe("KapiText mono", () => {
  it("suma la familia monoespaciada sin las primitivas de código", () => {
    renderKapi(
      <>
        <KapiText mono break="word">
          Ley 18.331, art. 3
        </KapiText>
        <KapiText>Texto común</KapiText>
      </>
    );
    const cita = screen.getByText("Ley 18.331, art. 3");
    expect(cita).toHaveClass("kapi-text--mono", "kapi-text--break-word");
    expect(cita).not.toHaveClass("kapi-code");
    expect(screen.getByText("Texto común")).not.toHaveClass("kapi-text--mono");
  });
});

describe("KapiText keepLineBreaks", () => {
  it("suma la clase que respeta los saltos; sin la prop, nada", () => {
    renderKapi(
      <>
        <KapiText keepLineBreaks>{"Artículo 1.\nArtículo 2."}</KapiText>
        <KapiText>Otro texto</KapiText>
      </>
    );
    expect(screen.getByText(/Artículo 1/)).toHaveClass("kapi-text--pre-line");
    expect(screen.getByText("Otro texto")).not.toHaveClass("kapi-text--pre-line");
  });
});

describe("KapiText leading", () => {
  it("cada paso de la escala llega como clase; sin la prop, hereda", () => {
    renderKapi(
      <>
        <KapiText leading="loose">Lectura larga</KapiText>
        <KapiText leading="tight">Rótulo</KapiText>
        <KapiText>Sin interlineado propio</KapiText>
      </>
    );
    expect(screen.getByText("Lectura larga")).toHaveClass("kapi-text--lh-loose");
    expect(screen.getByText("Rótulo")).toHaveClass("kapi-text--lh-tight");
    expect(screen.getByText("Sin interlineado propio").className).not.toMatch(/kapi-text--lh-/);
  });

  it("cada clase lee su token de la escala", () => {
    const css = readFileSync(join(import.meta.dirname, "typography.css"), "utf8");
    for (const paso of ["tight", "normal", "relaxed", "loose"]) {
      expect(css).toContain(`.kapi-text--lh-${paso} {\n  line-height: var(--kapi-lh-${paso});`);
    }
  });
});
