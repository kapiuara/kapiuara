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

// Acá había un test que exigía `transform: none` y `box-shadow: none` en una regla propia del
// compositor. Se fue con la regla: fijaba el MECANISMO (un override) en vez del resultado, y el
// mecanismo existía sólo porque `.kapi-btn:hover` levantaba 1px. Sin ese lift el override es código
// muerto, y el resultado —que el hover no desplace— lo cubre ahora un gate global en
// `styles/motionLifts.test.ts`, para toda la librería y no para estos dos botones.
describe("botones fantasma del composer en hover", () => {
  it("muestran el cambio de fondo, que es todo su feedback", () => {
    const body = bodyOf(".kapi-chatcomposer__side .kapi-btn--icon:hover:not(:disabled)");
    expect(body).toMatch(/background:\s*var\(--kapi-soft\)/);
  });
});
