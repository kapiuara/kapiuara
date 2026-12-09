import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * `KapiAppFrame` reserva el carril de la barra en su `<main>`, el que scrollea, para que la página no
 * se corra unos 10px al pasar de corta a larga. jsdom no aplica CSS: se mira en la fuente.
 *
 * Lo que se fija además es QUIÉN PINTA el carril reservado. En una app real
 * `html { scrollbar-gutter: stable }` dejó una franja blanca fija de 15px: el fondo de la página
 * estaba en un descendiente y nadie pintaba el carril del documento. Acá el carril es del
 * `__content`, que lo pinta con su propio fondo (el `background-clip` por defecto, `border-box`,
 * llega debajo de la barra) o, si es transparente, deja ver el `var(--kapi-bg)` del marco, que lo
 * contiene. Los dos son tokens de tema, así que vale en claro y en oscuro. La pista de la barra
 * es transparente (`kapi.css`), así que no tapa ese fondo.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const leer = (ruta: string) => readFileSync(join(SRC, ruta), "utf8");
const frame = parseRules(leer("components/layout/KapiAppFrame.css"));
const declarado = (selector: string, prop: string, context = "") =>
  frame.find((r) => r.selector === selector && r.context === context)?.props.get(prop)?.value;

describe("KapiAppFrame: carril de la barra del contenido", () => {
  it("el `<main>` que scrollea lo reserva, y la app lo apaga con --kapi-frame-gutter", () => {
    expect(declarado(".kapi .kapi-frame__content", "overflow-y")).toBe("auto");
    expect(declarado(".kapi .kapi-frame__content", "scrollbar-gutter")).toBe(
      "var(--kapi-frame-gutter, stable)"
    );
  });

  it("sólo el contenido: ninguna otra regla del marco ni de la base lo fija (nada sobre el documento)", () => {
    const otras = frame.filter((r) => r.props.has("scrollbar-gutter")).map((r) => r.selector);
    expect(otras).toEqual([".kapi .kapi-frame__content"]);
    for (const base of ["styles/kapi.css", "styles/shell.css", "styles/touch.css"]) {
      expect(parseRules(leer(base)).filter((r) => r.props.has("scrollbar-gutter"))).toEqual([]);
    }
  });

  it("el carril lo pinta el fondo del marco o el del propio contenido, nunca queda sin pintar", () => {
    expect(declarado(".kapi .kapi-frame", "background")).toBe("var(--kapi-bg)");
    // Sin `surface`, el contenido es transparente sobre el fondo del marco.
    expect(declarado(".kapi .kapi-frame__content", "background")).toBeUndefined();
    // Con `surface="inset"`, el contenido tiene fondo propio y nadie lo recorta al relleno.
    expect(
      declarado(
        ".kapi .kapi-frame--inset > .kapi-frame__body > .kapi-frame__content",
        "background",
        "@media (min-width: 769px)"
      )
    ).toBe("var(--kapi-bg)");
    expect(frame.filter((r) => r.props.has("background-clip"))).toEqual([]);
    const pista = /\*::-webkit-scrollbar-track\s*\{([^}]*)\}/.exec(leer("styles/kapi.css"))?.[1];
    expect(pista).toMatch(/background:\s*transparent/);
  });
});
