import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiHighlight } from "./KapiHighlight";

describe("KapiHighlight", () => {
  it("marca con `<mark>`, que es lo que un lector de pantalla puede anunciar", async () => {
    const { container } = renderKapi(<KapiHighlight text="un trámite vencido" query="trámite" />);
    const marcas = container.querySelectorAll("mark");
    expect(marcas).toHaveLength(1);
    expect(marcas[0]?.textContent).toBe("trámite");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el texto completo se lee igual, marcado o no", () => {
    // La propiedad que importa: resaltar no puede cambiar lo que dice.
    const { container } = renderKapi(<KapiHighlight text="un trámite vencido" query="á" />);
    expect(container.textContent).toBe("un trámite vencido");
  });

  it("sin consulta no marca nada y no deja un `<mark>` vacío", () => {
    const { container } = renderKapi(<KapiHighlight text="algo" />);
    expect(container.querySelectorAll("mark")).toHaveLength(0);
    expect(container.textContent).toBe("algo");
  });

  it("una consulta con caracteres de regex no rompe ni marca de más", () => {
    const { container } = renderKapi(<KapiHighlight text="foo(bar) y foo(baz)" query="foo(" />);
    expect(container.querySelectorAll("mark")).toHaveLength(2);
    expect(container.textContent).toBe("foo(bar) y foo(baz)");
  });

  it("acepta `className` y atributos nativos sin perder los propios", () => {
    const { container } = renderKapi(<KapiHighlight text="x" query="x" className="mia" data-testid="hl" />);
    // Por `data-slot` y no por una clase: la raíz no tiene clase propia (es estructura sin estilo),
    // así que el selector estable es el del contrato de partes.
    const raiz = container.querySelector('[data-slot="highlight"]');
    expect(raiz?.className).toContain("mia");
    expect(raiz?.getAttribute("data-testid")).toBe("hl");
  });

  it("sin tildes ni mayúsculas en la consulta igual marca, y `words` marca cada palabra", () => {
    const { container } = renderKapi(
      <KapiHighlight text="Reglamento de Trámites Académicos" query="tramites academicos" words />
    );
    expect([...container.querySelectorAll("mark")].map((m) => m.textContent)).toEqual([
      "Trámites",
      "Académicos"
    ]);
  });

  it("`accentSensitive` vuelve a exigir la tilde", () => {
    const { container } = renderKapi(<KapiHighlight text="trámite" query="tramite" accentSensitive />);
    expect(container.querySelectorAll("mark")).toHaveLength(0);
  });
});

describe("un <mark> suelto de la app", () => {
  it("se ve como el tramo de KapiHighlight, con fondo de aviso y tinta plena", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiHighlight.css"), "utf8");
    const regla = css.slice(css.indexOf(":is(mark, .kapi-highlight__hit) {"));
    expect(regla).toMatch(
      /^:is\(mark, \.kapi-highlight__hit\) \{\s*background: var\(--kapi-warning-bg\);\s*color: var\(--kapi-ink\);/
    );
  });
});
