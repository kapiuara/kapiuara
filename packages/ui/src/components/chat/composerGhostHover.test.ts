import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// jsdom no resuelve la cascada, así que el hover se fija leyendo el CSS desde disco.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "chat.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

const bodyOf = (selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) return "";
  return css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
};

describe("botones fantasma del composer en hover", () => {
  it("no se levantan ni ganan sombra", () => {
    const body = bodyOf(".kapi-chatcomposer__side .kapi-btn--icon:hover:not(:active):not(:disabled)");
    expect(body).toMatch(/transform:\s*none/);
    expect(body).toMatch(/box-shadow:\s*none/);
  });

  it("siguen mostrando el cambio de fondo", () => {
    const body = bodyOf(".kapi-chatcomposer__side .kapi-btn--icon:hover:not(:disabled)");
    expect(body).toMatch(/background:\s*var\(--kapi-soft\)/);
  });
});
