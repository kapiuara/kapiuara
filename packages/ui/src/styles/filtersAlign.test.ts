import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Una fila de filtros (`.kapi-filters`) con campos ETIQUETADOS (`KapiField`, o un control con
 * `label`, que se envuelve solo en uno) alinea sus controles por el borde de abajo: centrados, el
 * botón «Generar» y un campo sin etiqueta quedaban a media altura de la etiqueta de al lado. Las
 * apps lo parchaban con `style={{ alignItems: "flex-end" }}` en cada barra.
 *
 * Sin campos etiquetados la fila sigue centrada, como antes: chips, búsqueda y botones de una sola
 * línea con altos distintos (un select `sm` junto a los chips) se ven bien centrados, y así los
 * usa el demo. jsdom no aplica CSS, así que se verifica la regla.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = parseRules(readFileSync(join(SRC, "styles/kapi.css"), "utf8"));
const alignOf = (selectorTail: string) =>
  base.find((r) => r.selector.endsWith(selectorTail) && r.props.has("align-items"))?.props.get("align-items")
    ?.value;

describe(".kapi-filters", () => {
  it("con un campo etiquetado como hijo directo alinea los controles abajo", () => {
    expect(alignOf(".kapi-filters:has(> .kapi-field)")).toBe("flex-end");
  });

  it("sin campos etiquetados sigue centrada (como antes)", () => {
    expect(alignOf(".kapi-filters")).toBe("center");
  });
});
