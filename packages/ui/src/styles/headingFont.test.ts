import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * `brandTheme.fontHeading` sólo sirve si alguien usa el token que emite. El riesgo de esta función
 * es que el token quede declarado y nada lo lea: compilaría, pasaría los tipos, y la marca
 * seguiría teniendo una sola familia sin que nada avise.
 *
 * Desde disco porque vitest vacía los imports de CSS.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const kapiCss = readFileSync(join(AQUI, "kapi.css"), "utf8");
const tokensCss = readFileSync(join(AQUI, "..", "..", "..", "tokens", "tokens.css"), "utf8");
/** Sin comentarios, para que un selector citado dentro de uno no cuente como regla. */
const sinComentarios = kapiCss.replace(/\/\*[\s\S]*?\*\//g, "");

describe("tipografía de titulares", () => {
  it("el token existe y cae en la fuente del cuerpo, así que sin declararlo nada cambia", () => {
    expect(tokensCss).toMatch(/--kapi-font-heading:\s*var\(--kapi-font\)\s*;/);
  });

  it("los titulares bajo la raíz lo usan", () => {
    const regla =
      /:where\(\.kapi\[data-heading-font\]\)\s*:where\(h1,\s*h2,\s*h3,\s*h4,\s*h5,\s*h6\)\s*\{([^}]*)\}/.exec(
        sinComentarios
      );
    expect(regla, "ningún selector de titulares lee --kapi-font-heading").toBeTruthy();
    expect(regla?.[1]).toMatch(/font-family:\s*var\(--kapi-font-heading\)/);
  });

  it("va con especificidad CERO, para que una regla del host le gane", () => {
    // Con `:is()` quedaba en (0,1,1) y empataba con un `.host h1`: medido, en el orden adverso un
    // `<h1>` del host dentro de una raíz embebida perdía su tipografía.
    expect(sinComentarios).not.toMatch(/\.kapi\s+:is\(h1,/);
  });

  it("NO va anidada dentro de `.kapi`, que le antepondría la clase y la rompería", () => {
    // Esto se escapó una vez: anidada adentro del bloque, el `&` implícito compila a
    // `.kapi :where(.kapi) :where(h1..)`, que exige una raíz DENTRO de otra raíz. El test anterior
    // leía el selector del FUENTE y pasaba igual, mientras en el navegador los titulares de una app
    // con una sola raíz no recibían la fuente de marca. Lo que importa es que la regla arranque en
    // la columna 0: ahí no hay `&` que la contamine.
    expect(sinComentarios).toMatch(/\n:where\(\.kapi\[data-heading-font\]\) :where\(h1,/);
    expect(sinComentarios, "la regla quedó indentada, o sea anidada en otro bloque").not.toMatch(
      /\n[ \t]+:where\(\.kapi\[data-heading-font\]\) :where\(h1,/
    );
  });

  it("no alcanza a una raíz que NO declaró familia de titulares", () => {
    // El agujero que esto tapa: una regla que apunta al titular le gana a un valor HEREDADO aunque
    // esté en `:where()`. Medido en Chromium: un `<h2>` dentro de un `.doc { font-family: Georgia }`
    // perdía la Georgia mientras el `<p>` hermano la conservaba. O sea que la promesa de «sin
    // declararla nada cambia» era falsa para cualquier app que le ponga la fuente a un contenedor.
    // La única defensa es que la regla NO EXISTA sin el atributo.
    expect(sinComentarios, "la regla alcanza cualquier `.kapi`, declare o no titulares").not.toMatch(
      /:where\(\.kapi\) :where\(h1,/
    );
  });
});
