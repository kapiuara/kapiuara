import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";

/*
 * Un campo bloqueado cambia de SUPERFICIE, no de opacidad.
 *
 * `.kapisel--disabled` traía `opacity: 0.55` sobre toda la caja y era el único campo de la librería
 * que lo hacía: `.kapi-input:disabled`, `.kapi-inputbox.is-disabled` y el propio chip del select
 * usan los mismos tres tokens (`--kapi-soft` de fondo, `--kapi-muted` de tinta, `not-allowed` de
 * cursor). La diferencia no era cosmética: una opacidad apaga el CONTENIDO, así que hundía el
 * contraste del texto muy por debajo de AA y el motivo del bloqueo —«Elegí primero un país», que va
 * en el placeholder o en `help`— quedaba ilegible justo cuando más hace falta leerlo. Y un campo
 * desvaído se lee como uno a medio cargar, no como uno bloqueado a propósito.
 *
 * Esto no lo ve ningún test DOM (jsdom no aplica CSS) ni la regresión visual (la baseline habría
 * fotografiado el defecto desde el día uno). Se mira leyendo el CSS.
 */

const here = dirname(fileURLToPath(import.meta.url));
const read = (file: string) => readFileSync(join(here, file), "utf8");

const ruleOf = (css: string, selector: string) =>
  (css ? (parseRules(css) as { selector: string; props: Map<string, { value: string }> }[]) : []).find(
    (r) => r.selector === selector
  );

describe("campos bloqueados", () => {
  it("KapiSelect apaga cambiando la superficie, sin opacidad", () => {
    const rule = ruleOf(read("KapiSelect.css"), ".kapi .kapisel--disabled");
    expect(rule).toBeDefined();
    expect(rule?.props.get("background")?.value.trim()).toBe("var(--kapi-soft)");
    expect(rule?.props.get("color")?.value.trim()).toBe("var(--kapi-muted)");
    expect(rule?.props.get("cursor")?.value.trim()).toBe("not-allowed");
    // Lo que no tiene que estar: una opacidad apaga también el texto del motivo.
    expect(rule?.props.get("opacity")).toBeUndefined();
  });

  it("usa los mismos tokens que el resto de los campos bloqueados de la librería", () => {
    // La familia completa, para que un campo nuevo no invente su propia forma de apagarse.
    const base = read("../../styles/kapi.css");
    const familia = [
      ruleOf(base, ".kapi .kapi-input:disabled"),
      ruleOf(base, ".kapi .kapi-inputbox.is-disabled"),
      ruleOf(read("KapiSelect.css"), ".kapi .kapisel--disabled")
    ];
    for (const rule of familia) {
      expect(rule).toBeDefined();
      expect(rule?.props.get("background")?.value.trim()).toBe("var(--kapi-soft)");
      expect(rule?.props.get("color")?.value.trim()).toBe("var(--kapi-muted)");
      expect(rule?.props.get("opacity")).toBeUndefined();
    }
  });
});
