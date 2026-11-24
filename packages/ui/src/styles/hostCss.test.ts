import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(import.meta.dirname, "../..");
const leer = (rel: string) => readFileSync(join(RAIZ, rel), "utf8");

/**
 * El contrato de las dos salidas de «la app ES la página entera». Son CSS y empaquetado, que es
 * justo lo que ni los tests de DOM ni el typecheck miran: jsdom no aplica estilos, y un export
 * que apunta a un archivo que el build no emite rompe recién en el consumidor.
 */
describe("host.css: la entrada opt-in del reset del host", () => {
  it("resuelve el problema que dice resolver: margen 0 en html y body", () => {
    const css = leer("src/styles/host.css");
    const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(sinComentarios).toMatch(/html\s*,\s*body\s*\{[^}]*margin:\s*0/);
  });

  it("NO toca nada más que html, body y la raíz de la app", () => {
    const reglas = leer("src/styles/host.css")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .match(/^[^{}]+(?=\{)/gm)
      ?.map((s) => s.trim().replace(/\s+/g, " "));
    // Si alguien le agrega un reset de `*`, de tipografía o de componentes, esto se pone en rojo:
    // la hoja existe para UN problema medido, no para ser un reset de propósito general.
    expect(reglas).toEqual(["html, body", "html, body, body > #root"]);
  });

  it("el build la emite y el paquete la exporta, apuntando al mismo archivo", () => {
    const pkg = JSON.parse(leer("package.json")) as {
      exports: Record<string, unknown>;
      scripts: Record<string, string>;
    };
    expect(pkg.exports["./host.css"]).toBe("./dist/host.css");
    // El export sin el paso de build que lo produce es un 404 en el consumidor.
    expect(pkg.scripts.build).toContain("scripts/host-css.mjs");
    expect(leer("scripts/host-css.mjs")).toContain("dist/host.css");
  });
});

describe("KapiRoot fullscreen: el contrato vive en el CSS, no en la clase", () => {
  it("`.kapi` ya trae el alto de ventana: eso es lo que `fullscreen` deja pasar", () => {
    expect(leer("src/styles/shell.css")).toMatch(/\.kapi\s*\{[^}]*height:\s*100dvh/);
  });

  it("`kapi--embed` es lo que lo deshace, y por eso `fullscreen` lo omite", () => {
    const embed = /\.kapi\.kapi--embed\s*\{([^}]*)\}/.exec(leer("src/components/layout/KapiRoot.css"));
    expect(embed).not.toBeNull();
    // Si alguna de estas dos se va de la regla, omitir la clase deja de dar pantalla completa
    // y `fullscreen` pasaría a no hacer nada, con sus tests de clase igual de verdes.
    expect(embed?.[1]).toMatch(/height:\s*auto/);
    expect(embed?.[1]).toMatch(/display:\s*block/);
  });
});
