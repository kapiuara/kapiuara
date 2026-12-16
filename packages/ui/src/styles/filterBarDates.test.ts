import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.31.1: en una celda de 246px el chip de `KapiDateRangePicker` con sus dos fechas medía 337px y
 * tapaba el filtro de al lado: su campo es `inline-flex` al ancho del texto y nada lo acotaba. El
 * campo llena la celda y, con lugar para dos columnas, el rango ocupa dos para mostrar las dos fechas.
 * jsdom no aplica CSS: se mira la fuente.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/inputs/KapiFilterBar.css"), "utf8"));

it("a date chip fills its grid cell and its text can shrink", () => {
  const field = rules.find((r) => r.selector.includes("__grid") && r.selector.endsWith(".kapi-dp__field"));
  expect(field?.props.get("width")?.value).toBe("100%");
  const input = rules.find((r) => r.selector.includes("__grid") && r.selector.endsWith(".kapi-dp__input"));
  expect(input?.props.get("min-width")?.value).toBe("0");
  expect(input?.props.get("text-overflow")?.value).toBe("ellipsis");
});

it("a date range takes two columns only when the grid has them", () => {
  const range = rules.find(
    (r) => r.selector.includes(".kapi-dp--range.kapi-dp--chip") && r.props.get("grid-column")
  );
  expect(range?.props.get("grid-column")?.value).toBe("span 2");
  expect(range?.context).toContain("@container");
});
