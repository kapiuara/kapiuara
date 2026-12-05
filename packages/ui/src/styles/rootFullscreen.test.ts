import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * `.kapi` es `display: flex` SIN `flex-direction`, o sea fila. `KapiShell` lo necesita así: dibuja
 * el riel y el contenido como hermanos, uno al lado del otro.
 *
 * El precio lo pagaba la otra forma de usar la raíz: una app que ocupa la ventana con `fullscreen`
 * y arma su propio layout quiere lo contrario —cabecera arriba, cuerpo abajo, los dos a todo el
 * ancho—, y en una fila cada hijo se medía por su contenido. Medido en una app real
 * (un portal de demo, Chromium, ventana de 1360): 749px. Nada en el JSDoc lo anticipaba y el
 * síntoma no señala a la raíz.
 *
 * Este gate exige las dos mitades: que `kapi--app` apile en columna, y que `.kapi` NO cambie de
 * dirección, porque de la fila depende `KapiShell`.
 *
 * Desde disco porque vitest vacía los imports de CSS.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const kapiCss = readFileSync(join(AQUI, "kapi.css"), "utf8");
// La regla vive con el componente al que pertenece, al lado de la de `.kapi--embed`.
const rootCss = readFileSync(join(AQUI, "..", "components", "layout", "KapiRoot.css"), "utf8");

/** Quita los comentarios para que un selector citado adentro de uno no cuente como regla. */
const sinComentarios = kapiCss.replace(/\/\*[\s\S]*?\*\//g, "");
const rootSinComentarios = rootCss.replace(/\/\*[\s\S]*?\*\//g, "");

describe("raíz a pantalla completa: apila en columna", () => {
  it("`kapi--app` declara la columna", () => {
    const regla = /\.kapi\.kapi--app\s*\{([^}]*)\}/.exec(rootSinComentarios);
    expect(regla, "falta la regla de columna de la raíz a pantalla completa").toBeTruthy();
    expect(regla?.[1]).toMatch(/flex-direction:\s*column/);
  });

  it("la raíz embebida sigue siendo un bloque, no una columna", () => {
    const embed = /\.kapi\.kapi--embed\s*\{([^}]*)\}/.exec(rootSinComentarios);
    expect(embed?.[1]).toMatch(/display:\s*block/);
  });

  it("no toca la dirección de `.kapi`, de la que depende KapiShell", () => {
    const raiz = /(^|\})\s*\.kapi\s*\{/.exec(sinComentarios);
    expect(raiz, "no se encontró la regla de `.kapi`").toBeTruthy();
    // Sólo las declaraciones PROPIAS: `.kapi` anida reglas (`button`, `*`, media queries) y
    // varias de ellas sí usan `flex-direction: column` legítimamente.
    const desde = sinComentarios.slice((raiz?.index ?? 0) + (raiz?.[0].length ?? 0));
    const primeraAnidada = desde.indexOf("{");
    const cuerpo = desde.slice(0, primeraAnidada === -1 ? desde.length : primeraAnidada);
    expect(cuerpo).toContain("display: flex");
    expect(cuerpo).not.toMatch(/flex-direction\s*:\s*column/);
  });
});
