import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Tres huecos que encontró un consumidor en la 0.36.0, los tres de CSS y los tres invisibles para
 * jsdom (no aplica estilos). Por eso se miran en la fuente, desde disco: vitest vacía los imports
 * de CSS.
 *
 * 1. Un ítem del panel dibujado con `render={<Link />}` es un `<a>` sin la clase de enlace
 *    (`KapiPanelItem` no la pone), y el navegador lo subraya. Lo mismo una pestaña de `KapiTabs`
 *    con `render`: `.kapi-tab` nunca apagaba el subrayado.
 * 2. Los ítems de `KapiAccountMenu` usan `.kapi-ctxmenu__item`, pero el reset de enlace estaba
 *    sólo bajo `.kapi-ctxmenu`, y el menú de cuenta es `.kapi-acct`.
 * 3. El `__content` de `KapiAppFrame` scrollea pero no está posicionado: un `.kapi-sr-only`
 *    (absoluto) cerca del final del contenido toma como bloque contenedor la raíz y estira el
 *    documento entero, que scrollea con la cabecera adentro.
 */
const AQUI = dirname(fileURLToPath(import.meta.url));
const leer = (...ruta: string[]) =>
  readFileSync(join(AQUI, "..", "components", ...ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Cuerpo de la regla cuyo selector (lista completa, sin espacios de sobra) es exactamente `selector`. */
const cuerpo = (css: string, selector: string): string | undefined => {
  const reglas = css.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, sel, body] of reglas) {
    const lista = (sel ?? "")
      .split(",")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (lista.includes(selector)) return body;
  }
  return undefined;
};

describe("enlaces del router sin subrayado", () => {
  const navigation = leer("navigation", "navigation.css");

  it("todo `<a>` con la clase de ítem del panel apaga el subrayado, tenga o no la clase de enlace", () => {
    expect(cuerpo(navigation, "a.kapi-ctxitem")).toMatch(/text-decoration:\s*none/);
  });

  it("la pestaña de `KapiTabs` dibujada como `<a>` (con `render`) no se subraya", () => {
    expect(cuerpo(navigation, ".kapi-tabs .kapi-tab")).toMatch(/text-decoration:\s*none/);
  });

  it("los ítems enlace de `KapiAccountMenu` no se subrayan", () => {
    const acct = leer("layout", "KapiAccountMenu.css");
    expect(cuerpo(acct, ".kapi .kapi-acct a.kapi-ctxmenu__item")).toMatch(/text-decoration:\s*none/);
  });
});

describe("`KapiAppFrame`: el contenido es el bloque contenedor de sus absolutos", () => {
  it("`__content` está posicionado (un `.kapi-sr-only` no estira el documento)", () => {
    const frame = leer("layout", "KapiAppFrame.css");
    expect(cuerpo(frame, ".kapi .kapi-frame__content")).toMatch(/position:\s*relative/);
  });

  it("el modo fijo no lo despositiona", () => {
    const frame = leer("layout", "KapiAppFrame.css");
    expect(cuerpo(frame, ".kapi .kapi-frame--fijo > .kapi-frame__body > .kapi-frame__content")).not.toMatch(
      /position:/
    );
  });
});

describe("KapiAppFrame reserva el lugar de KapiBottomNav", () => {
  it("el contenido suma `--kapi-bottomnav-space` y `--kapi-reopen-space` a su relleno de abajo (0 sin barra)", () => {
    const frame = leer("layout", "KapiAppFrame.css");
    const regla = cuerpo(frame, ".kapi .kapi-frame__content") ?? "";
    expect(regla).toMatch(
      /padding-bottom:\s*calc\(\s*var\(--kapi-frame-pad, var\(--kapi-space-8\)\)\s*\+\s*var\(--kapi-bottomnav-space, 0px\)\s*\+\s*var\(--kapi-reopen-space, 0px\)\s*\)/
    );
  });
});
