import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { KapiCard } from "./KapiCard";
import { cardClasses } from "./cardLogic";

/*
 * Una card dentro de otra sumaba su sombra a la de afuera y el borde se veía sucio; con tres
 * niveles, peor. `nested` la deja sin sombra y con borde de línea fina, para que se lea como una
 * subdivisión. jsdom no aplica CSS: acá se prueba la clase que escribe el componente y la regla que
 * la usa.
 */
const here = dirname(fileURLToPath(import.meta.url));

describe("KapiCard · nested", () => {
  it("no escribe nada sin pedirlo", () => {
    expect(cardClasses()).not.toContain("kapi-card--nested");
    const { container } = renderKapi(<KapiCard title="Plan">contenido</KapiCard>);
    expect(container.querySelector(".kapi-card")).not.toHaveClass("kapi-card--nested");
  });

  it("marca sólo a la card de adentro, no a la de afuera", () => {
    const { container } = renderKapi(
      <KapiCard title="Curso de ingreso">
        <KapiCard nested title="Debe aprobar este plan">
          contenido
        </KapiCard>
      </KapiCard>
    );
    const cards = Array.from(container.querySelectorAll(".kapi-card"));
    expect(cards).toHaveLength(2);
    expect(cards[0]).not.toHaveClass("kapi-card--nested");
    expect(cards[1]).toHaveClass("kapi-card--nested");
  });

  it("se combina con el resto de las variantes sin pisarlas", () => {
    expect(cardClasses({ nested: true, flush: true, tone: "danger" })).toContain("kapi-card--nested");
    expect(cardClasses({ nested: true, flush: true, tone: "danger" })).toContain("kapi-panelcard--flush");
  });

  it("la regla apaga la sombra y trae su propio borde, sin depender del orden de las hojas", () => {
    const css = readFileSync(join(here, "KapiCard.css"), "utf8");
    const rule = parseRules(css).find((r) => r.selector.includes("kapi-card--nested"));
    expect(rule?.props.get("box-shadow")?.value).toBe("none");
    // Trae el borde él solo: anidar no obliga a acordarse también de `bordered`.
    expect(rule?.props.get("border")?.value).toContain("--kapi-card-border");
    // Dos compuestos, así le gana a la sombra de `.kapi-card` por especificidad y no por orden.
    expect(rule?.selector).toContain(".kapi-panelcard.kapi-card--nested");
  });
});
