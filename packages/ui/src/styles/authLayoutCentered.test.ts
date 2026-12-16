import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * 2.31.1: `layout="centered"` sin texto de presentación reservaba la columna del texto (36rem) vacía y
 * dejaba el formulario corrido a la derecha. jsdom no aplica CSS: se mira la fuente.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/layout/KapiAuthLayout.css"), "utf8"));

it("a centered layout without copy reserves no column for it", () => {
  const root = rules.find((r) => r.selector.endsWith(".kapi-auth--centered:not(:has(.kapi-auth__copy))"));
  expect(root?.context).toContain("min-width: 769px");
  expect(root?.props.get("grid-template-columns")?.value).not.toContain("36rem");
  expect(root?.props.get("column-gap")?.value).toBe("0");
});
