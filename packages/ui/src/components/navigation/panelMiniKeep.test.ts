import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Esto NO se puede probar montando: jsdom no aplica CSS, así que un test DOM vería la tira presente
 * y en verde aunque la regla la oculte. Que es exactamente lo que pasó: `useKapiPanelMini` se
 * documentaba como el punto de extensión para que la app dibuje su propia tira, y el modo mini la
 * ocultaba con `display: none`. Medido en un consumidor: 2 chips en el DOM, cada uno de 0×0 px.
 *
 * Así que el gate mira el TEXTO de la hoja: la clase de escape tiene que seguir estando en las dos
 * listas de excepción. Es poco, pero es lo único que falla si alguien reescribe el selector.
 */
/** Sin comentarios: el comentario de la regla NOMBRA la clase, y contarlo falsearía la medición. */
const CSS = readFileSync(join(import.meta.dirname, "navigation.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

describe("modo mini · la salida para contenido propio de la app", () => {
  const reglas = CSS.split("}")
    .filter((b) => b.includes(".kapi-navmini") && b.includes(":not("))
    .filter((b) => /\.kapi-ctxlist/.test(b));

  it("hay exactamente dos listas de excepción, una por contexto (slot y panel)", () => {
    expect(reglas).toHaveLength(1);
    const selector = reglas[0] as string;
    expect(selector.match(/:not\(/g)).toHaveLength(2);
  });

  it("las dos dejan pasar `.kapi-mini-keep`", () => {
    const selector = reglas[0] as string;
    expect(selector.match(/\.kapi-mini-keep/g)).toHaveLength(2);
  });

  it("y siguen ocultando el resto del contenido propio", () => {
    expect(reglas[0]).toContain("display: none");
  });

  it("el hook nombra la clase, para que no haya que descubrirla", () => {
    const hook = readFileSync(join(import.meta.dirname, "panelMini.tsx"), "utf8");
    expect(hook).toContain("kapi-mini-keep");
  });
});
