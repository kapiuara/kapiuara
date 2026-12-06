import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * El marco impreso. `KapiAppFrame` y `KapiShell` miden la ventana y scrollean adentro, así que en
 * papel salía sólo lo que entraba en una pantalla, con la cabecera y los paneles. Una app de
 * documentos lo tapaba con `!important` sobre `.kapi-frame*`. jsdom no aplica CSS ni `@media print`,
 * así que la regla se mira en la fuente.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const leer = (...ruta: string[]) =>
  readFileSync(join(AQUI, "..", ...ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Contenido del bloque `@media print`, por conteo de llaves. */
const bloquePrint = (css: string): string => {
  const abre = css.indexOf("{", css.indexOf("@media print"));
  expect(abre).toBeGreaterThan(0);
  let nivel = 0;
  let i = abre;
  for (; i < css.length; i++) {
    if (css[i] === "{") nivel++;
    else if (css[i] === "}" && --nivel === 0) break;
  }
  return css.slice(abre + 1, i);
};

const regla = (css: string, selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  expect(at, `falta la regla ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

describe("impresión del marco", () => {
  const frame = bloquePrint(leer("components", "layout", "KapiAppFrame.css"));
  const shell = bloquePrint(leer("components", "layout", "KapiShell.css"));

  it("KapiAppFrame fluye: raíz, marco, cuerpo y contenido sin alto fijo ni scroll propio", () => {
    expect(regla(frame, ".kapi:not(.kapi--embed):has(> .kapi-frame)")).toMatch(
      /height:\s*auto[\s\S]*overflow:\s*visible/
    );
    expect(regla(frame, ".kapi .kapi-frame")).toMatch(/height:\s*auto[\s\S]*max-height:\s*none/);
    expect(regla(frame, ".kapi .kapi-frame > .kapi-frame__body")).toMatch(/display:\s*block/);
    const contenido = regla(frame, ".kapi .kapi-frame > .kapi-frame__body > .kapi-frame__content");
    expect(contenido).toMatch(/overflow:\s*visible/);
    expect(contenido).toMatch(/padding:\s*0/);
    expect(contenido).toMatch(/border:\s*0/);
    expect(regla(frame, ".kapi .kapi-frame .kapi-frame__column")).toMatch(/max-width:\s*none/);
  });

  it("KapiAppFrame no imprime la cabecera, los paneles ni lo marcado kapi-noprint", () => {
    expect(frame).toMatch(
      /\.kapi \.kapi-frame > \.kapi-frame__header,\s*\.kapi \.kapi-frame > \.kapi-frame__body > :not\(\.kapi-frame__content\),\s*\.kapi \.kapi-frame \.kapi-noprint\s*\{\s*display:\s*none/
    );
  });

  it("KapiShell fluye y no imprime rail, paneles ni sus botones", () => {
    expect(regla(shell, ".kapi:not(.kapi--embed):has(> .kapi-content)")).toMatch(
      /height:\s*auto[\s\S]*overflow:\s*visible/
    );
    expect(shell).toMatch(/> :is\(\.kapi-rail, \.kapi-ctxslot\)/);
    expect(shell).toMatch(
      /:is\(\.kapi-ctxslot__reopen, \.kapi-paneltoggle, \.kapi-noprint\)\s*\{\s*display:\s*none/
    );
    expect(regla(shell, ".kapi:has(> .kapi-content) > .kapi-content")).toMatch(
      /overflow:\s*visible[\s\S]*padding:\s*0/
    );
  });

  it("sin !important: la app todavía puede decidir otra cosa", () => {
    expect(frame).not.toMatch(/!important/);
    expect(shell).not.toMatch(/!important/);
  });
});
