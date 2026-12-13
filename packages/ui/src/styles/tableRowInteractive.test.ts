import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.21.0, filas de KapiTable/KapiDataTable. jsdom no aplica CSS: se mira la fuente.
 * - Una fila que se abre (`onRowClick`) o que lleva enlace (`getRowHref`) se ve interactiva: fondo
 *   al pasar el puntero (token con override oscuro), mano y foco visible por teclado.
 * - El texto de sus celdas sigue seleccionable (copiar un documento): nada de `user-select: none`.
 * - Una celda de caja cerrada (columna fija con ancho, o redimensionada) parte líneas en vez de
 *   pintarse encima de la columna de al lado.
 * - En tarjeta, la primera celda de una fila con expansor comparte el renglón del chevron.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(SRC, "components/data/KapiTable.css"), "utf8");
const rules = parseRules(css);
const find = (pred: (selector: string, context: string) => boolean) =>
  rules.filter((r) => pred(r.selector, r.context));

it("clickable and linked rows get the tinted hover, only where a pointer hovers", () => {
  const hover = find(
    (s, ctx) =>
      s.includes(".is-clickable") &&
      s.includes(".is-linked") &&
      s.includes(":hover") &&
      ctx.includes("hover: hover")
  );
  expect(hover.some((r) => r.props.get("background")?.value === "var(--kapi-primary-soft)")).toBe(true);
});

it("linked rows show the hand, and a clickable row has a keyboard focus ring", () => {
  expect(
    find((s) => s.endsWith("tr.is-linked")).some((r) => r.props.get("cursor")?.value === "pointer")
  ).toBe(true);
  const focus = find((s) => s.includes("tr.is-clickable:focus-visible"));
  expect(focus.some((r) => r.props.get("outline")?.value === "2px solid var(--kapi-primary)")).toBe(true);
});

it("interactive rows keep their text selectable", () => {
  const interactive = find((s) => /is-(clickable|linked)/.test(s));
  expect(interactive.some((r) => r.props.get("user-select")?.value === "none")).toBe(false);
});

it("bounded cells wrap instead of painting over the next column", () => {
  const bounded = find((s) => s.endsWith("td.is-bounded"));
  expect(bounded[0]?.props.get("white-space")?.value).toBe("normal");
  expect(bounded[0]?.props.get("overflow-wrap")?.value).toBe("anywhere");
});

it("in card mode the first data cell of an expandable row shares the chevron's line", () => {
  const head = find((s, ctx) => s.endsWith("td.kapi-cardhead") && ctx.includes("kapi-table"));
  expect(head[0]?.props.get("order")?.value).toBe("-2");
  const cb = find((s, ctx) => s.endsWith("td.kapi-cbcol") && ctx.includes("kapi-table"));
  expect(cb.some((r) => r.props.get("order")?.value === "-3")).toBe(true);
});

it("the row link has its own library styling", () => {
  const link = find((s) => s.endsWith(".kapi-rowlink"));
  expect(link[0]?.props.get("color")?.value).toBe("var(--kapi-primary-ink)");
});
