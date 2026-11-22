import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { dividerClasses, KapiDivider } from "./KapiDivider";

describe("KapiDivider", () => {
  it("es un separador con su orientación anunciada", async () => {
    const { container } = render(<KapiDivider />);
    const sep = screen.getByRole("separator");
    expect(sep).toHaveClass("kapi-divider");
    expect(sep).toHaveAttribute("aria-orientation", "horizontal");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("vertical separa en una fila", () => {
    render(<KapiDivider orientation="vertical" />);
    const sep = screen.getByRole("separator");
    expect(sep).toHaveClass("kapi-divider--vertical");
    expect(sep).toHaveAttribute("aria-orientation", "vertical");
  });

  it("con texto, la línea queda a los dos lados y el texto en el medio", () => {
    const { container } = render(<KapiDivider label="o" />);
    expect(screen.getByRole("separator")).toHaveClass("kapi-divider-labeled");
    expect(container.querySelectorAll(".kapi-divider")).toHaveLength(2);
    expect(screen.getByText("o")).toBeInTheDocument();
  });

  /*
   * PUNTEADO, y no es un capricho estético: separa grupos de cosas DENTRO de una tarjeta, donde la
   * línea sólida ya separa las tarjetas entre sí. Es lo que pide una lista de parámetros, una de
   * permisos o cualquier ficha con secciones.
   *
   * Y existe porque hacerlo desde afuera es una trampa: `.kapi-divider` dibuja con `background` y
   * `height: 1px`, NO con un borde, así que el `border-top: dashed` que escribiría cualquiera se
   * pinta ENCIMA de la línea sólida y queda una raya doble y pesada. Pasó en el piloto de `portal`
   * y sólo se vio en una captura.
   */
  it("punteado: una sola línea, no una encima de la otra", () => {
    render(<KapiDivider dashed />);
    const sep = screen.getByRole("separator");
    expect(sep).toHaveClass("kapi-divider");
    expect(sep).toHaveClass("kapi-divider--dashed");
  });

  it("punteado y vertical se combinan", () => {
    render(<KapiDivider dashed orientation="vertical" />);
    const sep = screen.getByRole("separator");
    expect(sep).toHaveClass("kapi-divider--vertical");
    expect(sep).toHaveClass("kapi-divider--dashed");
  });

  it("también cuando lleva texto", () => {
    const { container } = render(<KapiDivider dashed label="o" />);
    for (const linea of container.querySelectorAll(".kapi-divider"))
      expect(linea).toHaveClass("kapi-divider--dashed");
  });

  /*
   * ESTE MIRA EL CSS, no las clases, y por eso existe.
   *
   * Los tests de arriba sólo prueban qué clases se ponen, y jsdom no aplica hojas: con eso, un
   * separador vertical punteado pasaba en verde estando INVISIBLE. `--dashed` pone `height: 0`
   * para que el borde sea la única línea y viene después de `--vertical` con la misma
   * especificidad, así que le ganaba su `height: auto`. Lo encontró una revisión, no un test.
   */
  it("el vertical punteado repone su alto: la regla combinada no lo deja en cero", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiDivider.css"), "utf8");
    // SIN COMENTARIOS: el comentario de esa regla NOMBRA `height: auto` para explicar por qué
    // está, así que buscándolo sobre el texto crudo el test pasaba aunque se borrara la
    // declaración. Lo mostró una mutación, no una relectura.
    const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const desde = sinComentarios.slice(
      sinComentarios.indexOf(".kapi-divider--dashed.kapi-divider--vertical")
    );
    const bloque = desde.slice(0, desde.indexOf("}"));
    expect(bloque).toMatch(/height:\s*auto/);
  });

  it("`dividerClasses` es pura y refleja lo mismo", () => {
    expect(dividerClasses({ dashed: true })).toBe("kapi-divider kapi-divider--dashed");
    expect(dividerClasses()).toBe("kapi-divider");
  });
});
