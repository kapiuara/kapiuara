import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * `KapiSkipLink` escondido se corre fuera de la pantalla con `transform`, pero su sombra (12px de
 * desplazamiento y 30px de difuminado) asomaba como una mancha gris arriba a la izquierda. jsdom no
 * aplica CSS, así que se mira la fuente: escondido no pinta nada (sin sombra y transparente), y
 * todo aparece recién con el foco.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(AQUI, "..", "components", "navigation", "KapiSkipLink.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

const cuerpo = (selector: string): string => {
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const lista = (sel ?? "").split(",").map((s) => s.trim().replace(/\s+/g, " "));
    if (lista.includes(selector)) return body ?? "";
  }
  return "";
};

describe("KapiSkipLink escondido no pinta nada", () => {
  const oculto = cuerpo(".kapi .kapi-skiplink");
  const enfocado = cuerpo(".kapi .kapi-skiplink:focus");

  it("sin foco no tiene sombra", () => {
    expect(oculto).toMatch(/box-shadow:\s*none/);
  });

  it("sin foco es transparente (nada asoma aunque el desplazamiento no alcance)", () => {
    expect(oculto).toMatch(/opacity:\s*0\s*;/);
  });

  it("con foco recupera la sombra y la opacidad", () => {
    expect(enfocado).toMatch(/box-shadow:\s*var\(--kapi-skiplink-shadow,\s*var\(--kapi-shadow-menu\)\)/);
    expect(enfocado).toMatch(/opacity:\s*1/);
  });

  it("no se esconde con display ni visibility (lo sacaría del orden de tabulación)", () => {
    expect(oculto).not.toMatch(/display:\s*none|visibility:\s*hidden/);
  });

  it("las decisiones visuales son variables del componente con default en un token (S15)", () => {
    for (const v of ["bg", "fg", "radius"]) {
      expect(oculto).toMatch(new RegExp(`var\\(--kapi-skiplink-${v},\\s*var\\(--kapi-`));
    }
  });
});
