import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * `KapiCard tone` se marca de tres formas (`toneMark`): un punto de estado (por defecto), un borde
 * del color del tono o el filo al inicio con el borde teñido (el aspecto de antes). El punto va
 * delante del título si hay título; sin cabecera, en la esquina del final, dentro del relleno. jsdom
 * no aplica CSS: se mira la fuente.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/layout/KapiCard.css"), "utf8"));
// El valor que queda en cascada para el selector: la última regla que lo declara.
const declared = (selector: string, prop: string) =>
  rules
    .filter((r) => r.selector === selector && r.props.has(prop))
    .at(-1)
    ?.props.get(prop)?.value;

const CARD = ".kapi .kapi-panelcard";
const DOT_TITLE = `${CARD}.kapi-card--mark-dot > .kapi-panelcard__head > [data-slot="card-title"]::before`;
const DOT_HEAD = `${CARD}.kapi-card--mark-dot > .kapi-panelcard__head:not(:has(> [data-slot="card-title"]))::before`;
const DOT_CORNER = `${CARD}.kapi-card--mark-dot:not(:has(> .kapi-panelcard__head))::before`;

describe("KapiCard toneMark", () => {
  it("stripe conserva el aspecto de antes: borde teñido y filo de acento al inicio", () => {
    expect(declared(`${CARD}.kapi-card--mark-stripe`, "border")).toBe(
      "1px solid var(--kapi-card-tone-border)"
    );
    expect(declared(`${CARD}.kapi-card--mark-stripe`, "border-inline-start")).toBe(
      "3px solid var(--kapi-card-tone)"
    );
  });

  it("outline: borde de 1px del color pleno del tono, sin filo ni fondo", () => {
    expect(declared(`${CARD}.kapi-card--mark-outline`, "border")).toBe("1px solid var(--kapi-card-tone)");
    expect(declared(`${CARD}.kapi-card--mark-outline`, "border-inline-start")).toBeUndefined();
    expect(declared(`${CARD}.kapi-card--mark-outline`, "background")).toBeUndefined();
  });

  it("el tono solo ya no dibuja borde: la card queda neutra salvo su marca", () => {
    const toneBorder = rules.filter(
      (r) => /kapi-card--tone-/.test(r.selector) && [...r.props.keys()].some((p) => p.startsWith("border"))
    );
    expect(toneBorder).toEqual([]);
  });

  it("dot con título: un círculo del tono delante del texto, centrado en la línea", () => {
    expect(declared(DOT_TITLE, "content")).toBe('""');
    expect(declared(DOT_TITLE, "display")).toBe("inline-block");
    expect(declared(DOT_TITLE, "vertical-align")).toBe("middle");
    expect(declared(DOT_TITLE, "border-radius")).toBe("50%");
    expect(declared(DOT_TITLE, "background")).toBe("var(--kapi-card-tone)");
    expect(declared(DOT_TITLE, "margin-inline-end")).toBeDefined();
    expect(declared(DOT_TITLE, "position")).toBeUndefined();
  });

  it("dot con cabecera sin título (sólo acciones): al inicio de la cabecera", () => {
    expect(declared(DOT_HEAD, "content")).toBe('""');
    expect(declared(DOT_HEAD, "background")).toBe("var(--kapi-card-tone)");
  });

  it("dot sin cabecera: en la esquina del final, dentro del relleno, con propiedades lógicas", () => {
    expect(declared(DOT_CORNER, "content")).toBe('""');
    expect(declared(DOT_CORNER, "position")).toBe("absolute");
    expect(declared(DOT_CORNER, "inset-block-start")).toBeDefined();
    expect(declared(DOT_CORNER, "inset-inline-end")).toBeDefined();
    expect(declared(DOT_CORNER, "right")).toBeUndefined();
    expect(declared(DOT_CORNER, "background")).toBe("var(--kapi-card-tone)");
    expect(declared(`${CARD}.kapi-card--mark-dot:not(:has(> .kapi-panelcard__head))`, "position")).toBe(
      "relative"
    );
  });

  it("selected va después de las marcas, así la elegida gana el borde", () => {
    const at = (sel: string) => rules.findIndex((r) => r.selector === sel);
    expect(at(`${CARD}.kapi-card--selected`)).toBeGreaterThan(at(`${CARD}.kapi-card--mark-stripe`));
    expect(at(`${CARD}.kapi-card--selected`)).toBeGreaterThan(at(`${CARD}.kapi-card--mark-outline`));
  });
});
