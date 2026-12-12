import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * En texto corrido todo link se lee igual: tinta del tema, subrayado, con el tamaño y el peso de la
 * frase. Antes un `<a>` sin clase lo tomaba de la base, pero un `kapi-link` (el link compacto de las
 * migas y las acciones de tabla: chico y en negrita) conservaba ese aspecto en medio del párrafo, y
 * un artículo mezclaba dos clases de link. Un botón dibujado como `<a>` (`kapi-btn`) no es un link de
 * texto y queda afuera. jsdom no aplica CSS: la regla se lee en la fuente.
 */
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "prose.css"), "utf8");
const SELECTOR = ".kapi .kapi-prose a:where(:not([class]), .kapi-link)";

describe("prose.css: links en texto corrido", () => {
  const regla = () => {
    const r = (
      parseRules(css) as { selector: string; props: Map<string, { value: string }>; context: string }[]
    ).find((x) => x.selector === SELECTOR && x.context === "");
    expect(r, `falta ${SELECTOR} en pantalla`).toBeDefined();
    return r!.props;
  };

  it("toman la tinta del tema y van subrayados", () => {
    expect(regla().get("color")?.value).toBe("var(--kapi-primary-ink)");
    expect(regla().get("text-decoration-line")?.value).toBe("underline");
  });

  it("heredan el tamaño y el peso de la frase (sin el aspecto compacto de control)", () => {
    expect(regla().get("font-size")?.value).toBe("inherit");
    expect(regla().get("font-weight")?.value).toBe("inherit");
  });
});
