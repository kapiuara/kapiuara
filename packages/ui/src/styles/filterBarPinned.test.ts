import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.21.0: un select de `pinned` quedaba en «Plan: |» a 1366px. La caja `pinned` se medía por su
 * contenido y un hijo con `min-width` en porcentaje (`KapiField minWidth="md"` = `min(240px, 100%)`)
 * es un porcentaje cíclico: al medir cuenta 0 y al dibujar 240px, así que el grupo quedaba corto y
 * el select de al lado se encogía hasta perder el valor. En ancho de escritorio `pinned` no tiene
 * caja (`display: contents`): sus hijos son cajas de la fila, el porcentaje se resuelve contra la
 * fila, y un chip de la barra no se encoge por debajo de su rótulo y su valor.
 * jsdom no aplica CSS: se mira la fuente.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiFilterBar.css"), "utf8"));

it("pinned has no box of its own at desktop widths", () => {
  const pinned = rules.find(
    (r) => r.selector.endsWith(".kapi-filterbar__pinned") && r.context.includes("min-width: 576px")
  );
  expect(pinned?.props.get("display")?.value).toBe("contents");
});

it("a chip select in the bar never shrinks below its label and value", () => {
  const chip = rules.find((r) => r.selector.includes(".kapisel--chip") && r.selector.includes("filterbar"));
  expect(chip?.props.get("flex-shrink")?.value).toBe("0");
});

it("the component measures pinned by its children, since it has no box", () => {
  const tsx = readFileSync(join(SRC, "components/inputs/KapiFilterBar.tsx"), "utf8");
  expect(tsx).toContain("filterBarGroupWidth");
});
